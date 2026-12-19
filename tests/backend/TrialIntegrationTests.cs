using ITInventory.Application.Settings;
using ITInventory.Domain.Settings;
using ITInventory.Persistence;
using ITInventory.Persistence.Settings;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ITInventory.Tests;

[Trait("Category", "Integration")]
public sealed class TrialIntegrationTests : IClassFixture<PostgresFixture>
{
    private readonly PostgresFixture fixture;

    public TrialIntegrationTests(PostgresFixture fixture) => this.fixture = fixture;

    [Fact]
    public async Task ConcurrentCreationKeepsOnePersistentRecordAsync()
    {
        await using var services = new ServiceCollection().AddTrialStorage(fixture.Connection).BuildServiceProvider();
        await using var scope = services.CreateAsyncScope();
        var reader = scope.ServiceProvider.GetRequiredService<ITrialStore>();
        Assert.Null(await reader.ReadAsync(default));

        async Task<Trial> CreateAsync()
        {
            await using var writer = services.CreateAsyncScope();
            return await writer.ServiceProvider.GetRequiredService<ITrialStore>()
                .GetOrCreateAsync(Trial.New(TimeProvider.System), default);
        }

        var results = await Task.WhenAll(Enumerable.Range(0, 12).Select(_ => CreateAsync()));
        Assert.All(results, x => Assert.Equal(results[0], x));
        Assert.Equal(results[0], await CreateAsync());
        Assert.Equal(results[0], await reader.ReadAsync(default));
        Assert.Equal(1, await scope.ServiceProvider.GetRequiredService<TrialDbContext>().Set<Trial>().CountAsync());
    }
}
