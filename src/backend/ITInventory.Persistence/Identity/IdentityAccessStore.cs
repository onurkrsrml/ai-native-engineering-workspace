using System.Security.Cryptography;
using System.Text;
using ITInventory.Application.Identity;
using ITInventory.Domain.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SignInResult = ITInventory.Application.Identity.SignInResult;

namespace ITInventory.Persistence.Identity;

internal sealed class IdentityAccessStore(IdentityDbContext db, UserManager<AccessUser> users, TimeProvider clock)
    : IIdentityAccessStore
{
    private const int FailureLimit = 5;
    private static readonly AccessUser DummyUser = new();
    private static readonly PasswordHasher<AccessUser> DummyHasher = new();
    private static readonly string DummyHash = DummyHasher.HashPassword(DummyUser, NewToken());

    public async Task<SignInResult> SignInAsync(string account, string password, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var normalized = users.NormalizeName(account);
        var rows = await db.Users.FromSql($"SELECT * FROM identity.users WHERE normalized_user_name = {normalized} FOR UPDATE")
            .ToListAsync(cancellationToken);
        var user = rows.SingleOrDefault();
        var now = clock.GetUtcNow();
        if (user is null || IsLocked(user, now))
        {
            DummyHasher.VerifyHashedPassword(DummyUser, DummyHash, password);
            return new();
        }

        var result = new SignInResult();
        if (!await users.CheckPasswordAsync(user, password))
            RegisterFailure(user, now);
        else if (user.TwoFactorEnabled)
        {
            var challenge = NewToken();
            user.ChallengeHash = Hash(challenge);
            user.ChallengeExpires = now.AddMinutes(5);
            result = new(Challenge: challenge);
        }
        else
            result = CompleteSignIn(user, now);

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return result;
    }

    public async Task<SignInResult> VerifyAsync(string challenge, string code, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var hash = Hash(challenge);
        var rows = await db.Users.FromSql($"SELECT * FROM identity.users WHERE challenge_hash = {hash} FOR UPDATE")
            .ToListAsync(cancellationToken);
        var user = rows.SingleOrDefault();
        var now = clock.GetUtcNow();
        if (user is null || IsLocked(user, now) || user.ChallengeExpires <= now)
            return new();

        var result = new SignInResult();
        if (code.Length != 6 || !code.All(char.IsAsciiDigit) ||
            !await users.VerifyTwoFactorTokenAsync(user, TokenOptions.DefaultAuthenticatorProvider, code))
            RegisterFailure(user, now);
        else
            result = CompleteSignIn(user, now);

        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return result;
    }

    public async Task<SessionResult> ReadSessionAsync(string session, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var hash = Hash(session);
        var rows = await db.Sessions.FromSql($"SELECT * FROM identity.sessions WHERE token_hash = {hash} FOR UPDATE")
            .ToListAsync(cancellationToken);
        var current = rows.SingleOrDefault();
        if (current is null || current.Revoked) return new(null);
        if (current.Expired) return new(null, Expired: true);

        var now = clock.GetUtcNow();
        if (SessionLifetime.HasExpired(current.Started, current.LastSeen, now))
        {
            current.Expired = true;
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return new(null, Expired: true);
        }

        var account = await db.Users.AsNoTracking().SingleAsync(
            user => user.Id == current.UserId && user.OrgId == current.OrgId, cancellationToken);
        if (now > current.LastSeen) current.LastSeen = now;
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return new(new(current.OrgId, account.CanReadInventory));
    }

    public Task RevokeAsync(string session, CancellationToken cancellationToken) =>
        db.Sessions.Where(current => current.TokenHash == Hash(session) && !current.Revoked)
            .ExecuteUpdateAsync(update => update.SetProperty(current => current.Revoked, true), cancellationToken);

    private SignInResult CompleteSignIn(AccessUser user, DateTimeOffset now)
    {
        user.AccessFailedCount = 0;
        user.LockoutEnd = null;
        ClearChallenge(user);
        var session = NewToken();
        db.Sessions.Add(new AccessSession
        {
            TokenHash = Hash(session),
            UserId = user.Id,
            OrgId = user.OrgId,
            Started = now,
            LastSeen = now
        });
        return new(Session: session);
    }

    private static bool IsLocked(AccessUser user, DateTimeOffset now)
    {
        if (user.LockoutEnd is not { } end) return false;
        if (now < end) return true;
        user.LockoutEnd = null;
        user.AccessFailedCount = 0;
        return false;
    }

    private static void RegisterFailure(AccessUser user, DateTimeOffset now)
    {
        if (++user.AccessFailedCount < FailureLimit) return;
        user.LockoutEnd = now.AddMinutes(15);
        ClearChallenge(user);
    }

    private static void ClearChallenge(AccessUser user)
    {
        user.ChallengeHash = null;
        user.ChallengeExpires = null;
    }

    private static string NewToken() => Convert.ToHexString(RandomNumberGenerator.GetBytes(32));

    private static string Hash(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
}
