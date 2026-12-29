using System.Buffers.Binary;
using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using ITInventory.Application.Asset;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Npgsql;

namespace ITInventory.Tests;

[Trait("Category", "Integration")]
public sealed class IdentityAccessTests(PostgresFixture database) : IClassFixture<PostgresFixture>, IAsyncLifetime
{
    private const string Origin = "https://127.0.0.1:8443";
    private const string Preview = "/api/v1/inventory-preview";
    private const string SignIn = "/api/v1/identity/sign-in";
    private const string Verification = "/api/v1/identity/verification";
    private const string SignOut = "/api/v1/identity/sign-out";
    private const string Session = "/api/v1/identity/session";
    private const string SessionCookie = "__Host-inventory-session";
    private const string Alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    private readonly string directory = Directory.CreateTempSubdirectory("inventory-access-").FullName;
    private readonly string[] passwords = Enumerable.Range(0, 6).Select(_ => Convert.ToHexString(RandomNumberGenerator.GetBytes(24))).ToArray();
    private readonly string[] keys = Enumerable.Range(0, 2).Select(_ => new string(
        Enumerable.Range(0, 40).Select(_ => Alphabet[RandomNumberGenerator.GetInt32(32)]).ToArray())).ToArray();
    private readonly TestClock clock = new();
    private readonly string key = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
    private WebApplicationFactory<Program> app = null!;

    public async Task InitializeAsync()
    {
        await using var connection = new NpgsqlConnection(database.Connection);
        await connection.OpenAsync();
        await using var reset = new NpgsqlCommand("TRUNCATE identity.sessions, identity.user_tokens, identity.users", connection);
        await reset.ExecuteNonQueryAsync();

        var secrets = Path.Combine(directory, "secrets");
        await File.WriteAllLinesAsync(secrets, passwords.Concat(keys));
        if (!OperatingSystem.IsWindows()) File.SetUnixFileMode(secrets, UnixFileMode.UserRead | UnixFileMode.UserWrite);
        app = new WebApplicationFactory<Program>().WithWebHostBuilder(host =>
        {
            host.UseContentRoot(AppContext.BaseDirectory).UseEnvironment("Development")
                .UseSetting("Trial:Origin", Origin).UseSetting("Trial:ProxyKey", key)
                .UseSetting("ConnectionStrings:Trial", database.Connection)
                .UseSetting("SyntheticAccess:Enabled", "true").UseSetting("SyntheticAccess:SecretsFile", secrets);
            host.ConfigureServices(services => services.RemoveAll<TimeProvider>().AddSingleton<TimeProvider>(clock));
        });
    }

    public async Task DisposeAsync()
    {
        try
        {
            if (app is not null) await app.DisposeAsync();
        }
        finally
        {
            Directory.Delete(directory, recursive: true);
        }
    }

    [Fact]
    public async Task SessionAndPermissionConstrainInventoryToTheSignedInOrganizationAsync()
    {
        using var anonymous = Client();
        using var denied = Client();
        using var north = Client();
        using var south = Client();
        await DeniedAsync(await anonymous.GetAsync(Preview), HttpStatusCode.Unauthorized, "session_required");
        (await LoginAsync(denied, "kuzey-temel", passwords[0])).EnsureSuccessStatusCode();
        await DeniedAsync(await denied.GetAsync(Preview), HttpStatusCode.Forbidden, "access_denied");
        Assert.False((await denied.GetFromJsonAsync<JsonElement>(Session)).GetProperty("canReadInventory").GetBoolean());

        (await LoginAsync(north, "kuzey-standart", passwords[1])).EnsureSuccessStatusCode();
        (await LoginAsync(south, "guney-standart", passwords[4])).EnsureSuccessStatusCode();
        var first = (await north.GetFromJsonAsync<InventoryPreview>(Preview))!;
        var second = (await south.GetFromJsonAsync<InventoryPreview>(Preview))!;
        Assert.Equal("Kuzey kurumu deneme envanteri", first.Content);
        Assert.Equal("Güney kurumu deneme envanteri", second.Content);
        Assert.NotEqual(first.OrganizationId, second.OrganizationId);
        await DeniedAsync(await north.GetAsync(Preview + "?orgId=" + second.OrganizationId), HttpStatusCode.Forbidden, "access_denied");
        north.DefaultRequestHeaders.Add("X-Organization-Id", second.OrganizationId.ToString());
        Assert.Equal(first, await north.GetFromJsonAsync<InventoryPreview>(Preview));
    }

    [Fact]
    public async Task PasswordAndTotpFailuresHaveTheSamePublicResponseAsync()
    {
        using var client = Client();
        await SignInFailureAsync(await LoginAsync(client, "bilinmeyen", passwords[0]));
        await SignInFailureAsync(await LoginAsync(client, "kuzey-bt", passwords[0]));
        var response = await LoginAsync(client, "kuzey-bt", passwords[2]);
        Assert.True((await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requiresVerification").GetBoolean());
        Assert.DoesNotContain(response.Headers.GetValues("Set-Cookie"), cookie =>
            cookie.StartsWith(SessionCookie + "=", StringComparison.Ordinal) && !cookie.StartsWith(SessionCookie + "=;", StringComparison.Ordinal));
        await DeniedAsync(await client.GetAsync(Preview), HttpStatusCode.Unauthorized, "session_required");

        foreach (var invalid in new[] { "", "abc123", Totp(keys[0], DateTimeOffset.UtcNow.AddMinutes(-10)) })
        {
            await SignInFailureAsync(await VerifyAsync(client, invalid));
            await DeniedAsync(await client.GetAsync(Preview), HttpStatusCode.Unauthorized, "session_required");
        }

        var verified = await VerifyAsync(client, Totp(keys[0], DateTimeOffset.UtcNow));
        verified.EnsureSuccessStatusCode();
        var cookie = Assert.Single(verified.Headers.GetValues("Set-Cookie"), value => value.StartsWith(SessionCookie + "=", StringComparison.Ordinal));
        foreach (var attribute in new[] { "httponly", "secure", "samesite=strict", "path=/" })
            Assert.Contains(attribute, cookie, StringComparison.OrdinalIgnoreCase);
        var preview = await client.GetAsync(Preview);
        Assert.Equal(HttpStatusCode.OK, preview.StatusCode);
        Assert.True(preview.Headers.CacheControl?.NoStore);
        Assert.True((await client.GetFromJsonAsync<JsonElement>(Session)).GetProperty("canReadInventory").GetBoolean());
        await SignInFailureAsync(await VerifyAsync(client, Totp(keys[0], DateTimeOffset.UtcNow)));
    }

    [Fact]
    public async Task LockoutCountsMixedAndConcurrentFailuresAndResetsOnlyAtTheBoundariesAsync()
    {
        using var client = Client();
        async Task FailPasswordsAsync(int count)
        {
            var responses = await Task.WhenAll(Enumerable.Range(0, count)
                .Select(_ => LoginAsync(client, "guney-bt", passwords[0])));
            foreach (var response in responses) await SignInFailureAsync(response);
        }

        await FailPasswordsAsync(3);
        (await LoginAsync(client, "guney-bt", passwords[5])).EnsureSuccessStatusCode();
        await SignInFailureAsync(await VerifyAsync(client, "invalid"));
        await SignInFailureAsync(await VerifyAsync(client, "invalid"));
        clock.Advance(TimeSpan.FromMinutes(15) - TimeSpan.FromSeconds(1));
        await SignInFailureAsync(await LoginAsync(client, "guney-bt", passwords[5]));
        await DeniedAsync(await client.GetAsync(Preview), HttpStatusCode.Unauthorized, "session_required");
        clock.Advance(TimeSpan.FromSeconds(1));

        await FailPasswordsAsync(4);
        (await LoginAsync(client, "guney-bt", passwords[5])).EnsureSuccessStatusCode();
        (await VerifyAsync(client, Totp(keys[1], DateTimeOffset.UtcNow))).EnsureSuccessStatusCode();
        await FailPasswordsAsync(4);
        (await LoginAsync(client, "guney-bt", passwords[5])).EnsureSuccessStatusCode();
        await SignInFailureAsync(await VerifyAsync(client, "invalid"));
        await SignInFailureAsync(await LoginAsync(client, "guney-bt", passwords[5]));
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task SessionExpiresAtIdleOrAbsoluteBoundaryAsync(bool active)
    {
        using var client = Client();
        using var previous = Client(cookies: false);
        var login = await LoginAsync(client, "kuzey-standart", passwords[1]);
        login.EnsureSuccessStatusCode();
        previous.DefaultRequestHeaders.Add("Cookie", ReadSessionCookie(login));
        if (active)
        {
            for (var minutes = 0; minutes < 696; minutes += 24)
            {
                clock.Advance(TimeSpan.FromMinutes(24));
                (await client.GetAsync(Preview)).EnsureSuccessStatusCode();
            }
            clock.Advance(TimeSpan.FromMinutes(23));
            (await client.GetAsync(Preview)).EnsureSuccessStatusCode();
            clock.Advance(TimeSpan.FromMinutes(1));
        }
        else
            clock.Advance(TimeSpan.FromMinutes(30));

        await DeniedAsync(await client.GetAsync(Preview), HttpStatusCode.Unauthorized, "session_expired");
        await DeniedAsync(await previous.GetAsync(Preview), HttpStatusCode.Unauthorized, "session_expired");
    }

    [Fact]
    public async Task SignOutRequiresCsrfAndInvalidatesTheServerSessionAsync()
    {
        using var client = Client();
        using var previous = Client(cookies: false);
        var login = await LoginAsync(client, "kuzey-standart", passwords[1]);
        login.EnsureSuccessStatusCode();
        previous.DefaultRequestHeaders.Add("Cookie", ReadSessionCookie(login));
        client.DefaultRequestHeaders.Remove("X-Inventory-Action");
        await DeniedAsync(await client.PostAsync(SignOut, null), HttpStatusCode.Forbidden, "access_denied");
        await DeniedAsync(await LoginAsync(client, "kuzey-standart", passwords[1]), HttpStatusCode.Forbidden, "access_denied");
        await DeniedAsync(await VerifyAsync(client, "123456"), HttpStatusCode.Forbidden, "access_denied");
        (await previous.GetAsync(Preview)).EnsureSuccessStatusCode();
        client.DefaultRequestHeaders.Add("X-Inventory-Action", "submit");
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsync(SignOut, null)).StatusCode);
        await DeniedAsync(await previous.GetAsync(Preview), HttpStatusCode.Unauthorized, "session_required");
    }

    private static string ReadSessionCookie(HttpResponseMessage response) =>
        response.Headers.GetValues("Set-Cookie").Single(value =>
            value.StartsWith(SessionCookie + "=", StringComparison.Ordinal) &&
            !value.StartsWith(SessionCookie + "=;", StringComparison.Ordinal)).Split(';')[0];

    private HttpClient Client(bool cookies = true)
    {
        var client = app.CreateClient(new() { BaseAddress = new Uri(Origin), HandleCookies = cookies });
        client.DefaultRequestHeaders.Add("Origin", Origin);
        client.DefaultRequestHeaders.Add("X-Trial-Proxy", key);
        client.DefaultRequestHeaders.Add("X-Inventory-Action", "submit");
        return client;
    }

    private static Task<HttpResponseMessage> LoginAsync(HttpClient client, string account, string password) =>
        client.PostAsJsonAsync(SignIn, new { account, password });

    private static Task<HttpResponseMessage> VerifyAsync(HttpClient client, string code) =>
        client.PostAsJsonAsync(Verification, new { code });

    private static async Task SignInFailureAsync(HttpResponseMessage response)
    {
        var problem = await DeniedAsync(response, HttpStatusCode.Unauthorized, "sign_in_failed");
        Assert.DoesNotContain(response.Headers, header => header.Key.Equals("Set-Cookie", StringComparison.OrdinalIgnoreCase));
        Assert.Equal("Giriş doğrulanamadı. Yeniden deneyin.", problem.GetProperty("title").GetString());
    }

    private static async Task<JsonElement> DeniedAsync(HttpResponseMessage response, HttpStatusCode status, string code)
    {
        Assert.Equal(status, response.StatusCode);
        Assert.True(response.Headers.CacheControl?.NoStore);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(code, problem.GetProperty("code").GetString());
        Assert.False(string.IsNullOrWhiteSpace(problem.GetProperty("requestId").GetString()));
        Assert.False(problem.TryGetProperty("content", out _));
        return problem;
    }

    private static string Totp(string key, DateTimeOffset time)
    {
        var bits = string.Concat(key.Select(character => Convert.ToString(Alphabet.IndexOf(character), 2).PadLeft(5, '0')));
        var secret = Enumerable.Range(0, bits.Length / 8)
            .Select(index => Convert.ToByte(bits.Substring(index * 8, 8), 2)).ToArray();
        Span<byte> counter = stackalloc byte[8];
        BinaryPrimitives.WriteInt64BigEndian(counter, time.ToUnixTimeSeconds() / 30);
        var hash = HMACSHA1.HashData(secret, counter);
        var value = BinaryPrimitives.ReadInt32BigEndian(hash.AsSpan(hash[^1] & 15)) & int.MaxValue;
        return (value % 1_000_000).ToString("D6", System.Globalization.CultureInfo.InvariantCulture);
    }

    private sealed class TestClock : TimeProvider
    {
        private DateTimeOffset now = TimeProvider.System.GetUtcNow();
        public override DateTimeOffset GetUtcNow() => now;
        public void Advance(TimeSpan interval) => now += interval;
    }
}
