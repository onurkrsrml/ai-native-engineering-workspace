using ITInventory.Application.Identity;

namespace ITInventory.Application.Asset;

public sealed record InventoryPreview(Guid OrganizationId, string Content);

public interface IInventoryPreviewStore
{
    Task<InventoryPreview?> ReadAsync(Guid organization, CancellationToken cancellationToken);
}

public sealed class ReadInventoryPreview(IInventoryPreviewStore store)
{
    public Task<InventoryPreview?> ExecuteAsync(AccessScope scope, Guid? requestedOrganization,
        CancellationToken cancellationToken) =>
        scope.CanReadInventory && (requestedOrganization is null || requestedOrganization == scope.OrganizationId)
            ? store.ReadAsync(scope.OrganizationId, cancellationToken)
            : Task.FromResult<InventoryPreview?>(null);
}
