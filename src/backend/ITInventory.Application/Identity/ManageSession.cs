namespace ITInventory.Application.Identity;

public sealed class ManageSession(IIdentityAccessStore store)
{
    public Task<SessionResult> ReadAsync(string? session, CancellationToken cancellationToken) =>
        session is { Length: 64 } ? store.ReadSessionAsync(session, cancellationToken) : Task.FromResult(new SessionResult(null));

    public Task RevokeAsync(string? session, CancellationToken cancellationToken) =>
        session is { Length: 64 } ? store.RevokeAsync(session, cancellationToken) : Task.CompletedTask;
}
