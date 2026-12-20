using ITInventory.Domain.Identity;

namespace ITInventory.Tests;

public class SessionLifetimeTests
{
    [Theory]
    [InlineData(29, 29, false)]
    [InlineData(30, 30, true)]
    [InlineData(719, 1, false)]
    [InlineData(720, 1, true)]
    public void ExpiryUsesBothBoundaries(int ageMinutes, int idleMinutes, bool expired)
    {
        var now = DateTimeOffset.UnixEpoch.AddDays(1);
        Assert.Equal(expired, SessionLifetime.HasExpired(now.AddMinutes(-ageMinutes), now.AddMinutes(-idleMinutes), now));
    }
}
