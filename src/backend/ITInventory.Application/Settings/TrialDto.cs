using ITInventory.Domain.Settings;

namespace ITInventory.Application.Settings;

public sealed record TrialDto(Guid Id, DateTimeOffset CreatedAt)
{
    public static TrialDto From(Trial trial) => new(trial.Id, trial.CreatedAt);
}
