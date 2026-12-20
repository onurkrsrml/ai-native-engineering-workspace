using ITInventory.Application.Settings;
using ITInventory.Domain.Settings;
using Microsoft.EntityFrameworkCore;

namespace ITInventory.Persistence.Settings;

public sealed class TrialStore(TrialDbContext db) : ITrialStore
{
    public Task<Trial?> ReadAsync(CancellationToken cancellationToken) =>
        db.Set<Trial>().AsNoTracking().Select(x => new Trial(x.Id, x.CreatedAt))
            .SingleOrDefaultAsync(cancellationToken);

    public async Task<Trial> GetOrCreateAsync(Trial candidate, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO trial (id, created_at) VALUES ({candidate.Id}, {candidate.CreatedAt}) ON CONFLICT (singleton) DO NOTHING",
            cancellationToken);
        // Ayrı sorgu eşzamanlı işlemin kesinleşen kaydını da görür.
        var saved = await ReadAsync(cancellationToken) ?? throw new InvalidOperationException();
        await transaction.CommitAsync(cancellationToken);
        return saved;
    }
}
