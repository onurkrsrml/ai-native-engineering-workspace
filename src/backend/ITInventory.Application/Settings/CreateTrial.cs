using ITInventory.Domain.Settings;

namespace ITInventory.Application.Settings;

public sealed class CreateTrial(ITrialStore store, TimeProvider clock)
{
    public async Task<TrialDto> ExecuteAsync(CancellationToken cancellationToken) =>
        TrialDto.From(await store.GetOrCreateAsync(Trial.New(clock), cancellationToken));
}
