namespace ITInventory.Domain.Identity;

public static class SessionLifetime
{
    public static bool HasExpired(DateTimeOffset started, DateTimeOffset lastSeen, DateTimeOffset now) =>
        now - started >= TimeSpan.FromHours(12) || now - lastSeen >= TimeSpan.FromMinutes(30);
}
