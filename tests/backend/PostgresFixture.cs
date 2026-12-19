using Testcontainers.PostgreSql;

namespace ITInventory.Tests;

public sealed class PostgresFixture : IAsyncLifetime
{
    private readonly PostgreSqlContainer postgres = new PostgreSqlBuilder("postgres:18.1-alpine")
        .WithPassword(Guid.NewGuid().ToString("N")).Build();

    public string Connection => postgres.GetConnectionString();

    public async Task InitializeAsync()
    {
        await postgres.StartAsync();
        var result = await postgres.ExecScriptAsync(await File.ReadAllTextAsync(Path.Combine(AppContext.BaseDirectory, "init.sql")));
        Assert.True(result.ExitCode == 0, result.Stderr);
    }

    public Task DisposeAsync() => postgres.DisposeAsync().AsTask();
}
