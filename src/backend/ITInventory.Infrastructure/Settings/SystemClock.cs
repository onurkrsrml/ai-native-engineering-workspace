namespace ITInventory.Infrastructure.Settings;

public sealed class SystemClock : TimeProvider
{
    public override DateTimeOffset GetUtcNow() => TimeProvider.System.GetUtcNow();
}
