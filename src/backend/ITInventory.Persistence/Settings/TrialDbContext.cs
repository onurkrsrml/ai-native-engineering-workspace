using ITInventory.Domain.Settings;
using Microsoft.EntityFrameworkCore;

namespace ITInventory.Persistence.Settings;

public sealed class TrialDbContext(DbContextOptions<TrialDbContext> options) : DbContext(options)
{
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        var row = modelBuilder.Entity<Trial>();
        row.ToTable("trial");
        row.Property<bool>("Singleton").HasColumnName("singleton").HasDefaultValue(true);
        row.HasKey("Singleton");
        row.Property(x => x.Id).HasColumnName("id");
        row.Property(x => x.CreatedAt).HasColumnName("created_at");
    }
}
