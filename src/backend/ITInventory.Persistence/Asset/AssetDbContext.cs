using Microsoft.EntityFrameworkCore;

namespace ITInventory.Persistence.Asset;

internal sealed class AssetDbContext(DbContextOptions<AssetDbContext> options) : DbContext(options)
{
}
