namespace ITInventory.Application.Settings;

public sealed class ReadTrial(ITrialStore store)
{
    public async Task<TrialDto?> ExecuteAsync(CancellationToken cancellationToken)
    {
        var trial = await store.ReadAsync(cancellationToken);
        return trial is null ? null : TrialDto.From(trial);
    }
}
