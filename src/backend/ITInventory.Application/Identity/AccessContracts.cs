namespace ITInventory.Application.Identity;

public sealed record SignInResult(string? Session = null, string? Challenge = null);
public sealed record AccessScope(Guid OrganizationId, bool CanReadInventory);
public sealed record SessionResult(AccessScope? Scope, bool Expired = false);

public interface IIdentityAccessStore
{
    Task<SignInResult> SignInAsync(string account, string password, CancellationToken cancellationToken);
    Task<SignInResult> VerifyAsync(string challenge, string code, CancellationToken cancellationToken);
    Task<SessionResult> ReadSessionAsync(string session, CancellationToken cancellationToken);
    Task RevokeAsync(string session, CancellationToken cancellationToken);
}

public interface ISyntheticIdentitySeed
{
    Task InitializeAsync(string secretsFile, CancellationToken cancellationToken);
}
