using ITInventory.Application.Asset;
using ITInventory.Persistence.Identity;
using Microsoft.EntityFrameworkCore;

namespace ITInventory.Persistence.Asset;

internal sealed class InventoryPreviewStore(IdentityDbContext db) : IInventoryPreviewStore
{
    public Task<InventoryPreview?> ReadAsync(Guid organization, CancellationToken cancellationToken) =>
        db.Database.SqlQuery<InventoryPreview>($"""
            SELECT org_id AS "OrganizationId", content AS "Content"
            FROM asset.inventory_preview WHERE org_id = {organization}
            """).SingleOrDefaultAsync(cancellationToken);
}
