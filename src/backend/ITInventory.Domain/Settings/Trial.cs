namespace ITInventory.Domain.Settings;

public sealed record Trial(Guid Id, DateTimeOffset CreatedAt)
{
    public static Trial New(TimeProvider clock)
    {
        var now = clock.GetUtcNow();
        return new(Guid.CreateVersion7(now), now);
    }
}
