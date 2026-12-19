using System.Net;
using System.Net.Http.Json;
using ITInventory.WebAPI.Settings;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace ITInventory.Tests;

[Trait("Category", "Integration")]
public class AccessTests : IClassFixture<PostgresFixture>
{
    private readonly PostgresFixture database;
    private const string Origin = "https://127.0.0.1:8443";
    private readonly string key = Guid.NewGuid().ToString("N");

    public AccessTests(PostgresFixture database) => this.database = database;

    private WebApplicationFactory<Program> Factory(string env = "Development", bool enabled = true, string? db = null) =>
        new WebApplicationFactory<Program>().WithWebHostBuilder(host =>
        {
            host.UseContentRoot(AppContext.BaseDirectory);
            host.UseEnvironment(env).UseSetting("Trial:Origin", Origin).UseSetting("Trial:ProxyKey", key)
                .UseSetting("ConnectionStrings:Trial", db ?? database.Connection);
            if (enabled) host.UseSetting("Trial:Enabled", "true");
        });

    private HttpClient Client(WebApplicationFactory<Program> app)
    {
        var client = app.CreateClient(new() { BaseAddress = new Uri(Origin) });
        client.DefaultRequestHeaders.Add("X-Trial-Proxy", key);
        client.DefaultRequestHeaders.Add("Origin", Origin);
        client.DefaultRequestHeaders.Add("X-Trial-Action", "create");
        return client;
    }

    [Theory]
    [InlineData("Production", true, "")]
    [InlineData("Corporate", true, "")]
    [InlineData("Development", false, "")]
    [InlineData("Development", true, "X-Forwarded-For")]
    [InlineData("Development", true, "Forwarded")]
    [InlineData("Development", true, "X-Trial-Action")]
    [InlineData("Development", true, "X-Trial-Proxy")]
    [InlineData("Development", true, "Origin")]
    public async Task RejectsUntrustedWritesAsync(string environment, bool enabled, string header)
    {
        await using var app = Factory(environment, enabled);
        using var client = Client(app);
        if (header.Length > 0)
        {
            client.DefaultRequestHeaders.Remove(header);
            client.DefaultRequestHeaders.Add(header, "untrusted");
        }
        var response = await client.PostAsync("/api/v1/trial", null);
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Contains("trial_403", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task TrialRejectsInputAndPersistsAsync()
    {
        await using var app = Factory();
        using var client = Client(app);
        const string path = "/api/v1/trial";
        var invalid = await client.PostAsync(path, new StringContent("private"));
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
        Assert.DoesNotContain("private", await invalid.Content.ReadAsStringAsync());
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync(path + "?q=x")).StatusCode);
        Assert.Null((await client.GetFromJsonAsync<TrialResult>(path))!.Trial);
        var success = await client.PostAsync(path, null);
        success.EnsureSuccessStatusCode();
        var saved = await success.Content.ReadFromJsonAsync<TrialResult>();
        Assert.NotNull(saved!.Trial);
        Assert.Equal(saved, await client.GetFromJsonAsync<TrialResult>(path));
    }

    [Fact]
    public async Task FailureIsSafeAsync()
    {
        await using var app = Factory(db: "Host=127.0.0.1;Port=1;Timeout=1");
        using var client = Client(app);
        var failure = await client.GetAsync("/api/v1/trial");
        Assert.Equal(HttpStatusCode.ServiceUnavailable, failure.StatusCode);
        var message = await failure.Content.ReadAsStringAsync();
        Assert.Contains("trial_503", message);
        Assert.DoesNotContain("Npgsql", message);
    }
}
