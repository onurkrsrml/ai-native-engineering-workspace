using ITInventory.Application.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace ITInventory.Persistence.Identity;

internal sealed class SyntheticIdentitySeed(IdentityDbContext db, UserManager<AccessUser> users, IUserStore<AccessUser> userStore) : ISyntheticIdentitySeed
{
    public async Task InitializeAsync(string secretsFile, CancellationToken cancellationToken)
    {
        var secrets = await File.ReadAllLinesAsync(secretsFile, cancellationToken);
        if (secrets.Length != 8 || secrets.Take(6).Any(password => password.Length < 15) ||
            secrets.Skip(6).Any(key => key.Length != 40 || key.Any(character => character is not (>= 'A' and <= 'Z' or >= '2' and <= '7'))))
            throw new InvalidOperationException("Sentetik kimlik girdisi geçersiz.");

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.Database.ExecuteSqlRawAsync("LOCK TABLE identity.users IN SHARE ROW EXCLUSIVE MODE", cancellationToken);
        for (var organization = 0; organization < 2; organization++)
        {
            var prefix = organization == 0 ? "kuzey" : "guney";
            var organizationId = Guid.Parse($"019b0000-0000-7000-8000-00000000000{organization + 1}");
            var roles = new[] { "temel", "standart", "bt" };
            for (var role = 0; role < roles.Length; role++)
            {
                var name = $"{prefix}-{roles[role]}";
                if (await users.FindByNameAsync(name) is not null) continue;

                var user = new AccessUser
                {
                    Id = Guid.CreateVersion7(),
                    UserName = name,
                    OrgId = organizationId,
                    CanReadInventory = role != 0,
                    TwoFactorEnabled = role == 2
                };
                EnsureSuccess(await users.CreateAsync(user, secrets[organization * roles.Length + role]));
                if (user.TwoFactorEnabled)
                {
                    await ((IUserAuthenticatorKeyStore<AccessUser>)userStore).SetAuthenticatorKeyAsync(user, secrets[6 + organization], cancellationToken);
                    EnsureSuccess(await users.UpdateAsync(user));
                }
            }
        }
        await transaction.CommitAsync(cancellationToken);
    }

    private static void EnsureSuccess(IdentityResult result)
    {
        if (!result.Succeeded) throw new InvalidOperationException("Sentetik hesap kurulamadı.");
    }
}
