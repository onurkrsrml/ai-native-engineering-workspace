namespace ITInventory.Application.Identity;

public sealed class SignIn(IIdentityAccessStore store)
{
    public Task<SignInResult> StartAsync(string account, string password, CancellationToken cancellationToken) =>
        store.SignInAsync(account, password, cancellationToken);

    public Task<SignInResult> VerifyAsync(string? challenge, string code, CancellationToken cancellationToken) =>
        challenge is { Length: 64 } ? store.VerifyAsync(challenge, code, cancellationToken) : Task.FromResult(new SignInResult());
}
