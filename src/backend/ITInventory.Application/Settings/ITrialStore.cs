using ITInventory.Domain.Settings;

namespace ITInventory.Application.Settings;

public interface ITrialStore
{
    Task<Trial?> ReadAsync(CancellationToken cancellationToken);
    Task<Trial> GetOrCreateAsync(Trial candidate, CancellationToken cancellationToken);
}
