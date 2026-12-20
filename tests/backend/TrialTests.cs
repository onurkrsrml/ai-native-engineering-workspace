using ITInventory.Application.Settings;
using ITInventory.Domain.Settings;
using NSubstitute;

namespace ITInventory.Tests;

public class TrialTests
{
    private readonly ITrialStore store = Substitute.For<ITrialStore>();

    [Fact]
    public async Task EmptyReadDoesNotCreateAsync()
    {
        Assert.Null(await new ReadTrial(store).ExecuteAsync(default));
        await store.DidNotReceiveWithAnyArgs().GetOrCreateAsync(default!, default);
    }

    [Fact]
    public async Task CreateReturnsStoredIdentityAndReadPreservesItAsync()
    {
        using var source = new CancellationTokenSource();
        var token = source.Token;
        var original = Trial.New(TimeProvider.System);
        var clock = Substitute.For<TimeProvider>();
        var now = DateTimeOffset.Parse("2026-12-19T10:00:00Z");
        clock.GetUtcNow().Returns(now);
        store.GetOrCreateAsync(Arg.Is<Trial>(x => x.Id.Version == 7 && x.CreatedAt == now && x.Id != original.Id), token)
            .Returns(original);
        store.ReadAsync(token).Returns(original);
        var saved = await new CreateTrial(store, clock).ExecuteAsync(token);
        Assert.Equal(original.Id, saved.Id);
        Assert.Equal(original.CreatedAt, saved.CreatedAt);
        Assert.Equal(saved, await new ReadTrial(store).ExecuteAsync(token));
    }
}
