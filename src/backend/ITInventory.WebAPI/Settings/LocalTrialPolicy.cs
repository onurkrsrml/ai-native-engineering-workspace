using System.Security.Cryptography;
using System.Text;

namespace ITInventory.WebAPI.Settings;

public sealed class LocalTrialPolicy(IHostEnvironment environment, IConfiguration config)
{
    public bool Allows(HttpRequest request)
    {
        var token = config["Trial:ProxyKey"];
        var origin = config["Trial:Origin"];
        if (!environment.IsDevelopment() || !config.GetValue<bool>("Trial:Enabled") ||
            token is not { Length: >= 32 } || !request.IsHttps ||
            !Uri.TryCreate(origin, UriKind.Absolute, out var site) ||
            site.Scheme != "https" || site.Host != "127.0.0.1" ||
            origin != $"https://{request.Host}" || request.Headers.ContainsKey("Forwarded") ||
            request.Headers.Keys.Any(key => key.StartsWith("X-Forwarded-", StringComparison.OrdinalIgnoreCase)))
            return false;

        if (!CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(token),
            Encoding.UTF8.GetBytes(request.Headers["X-Trial-Proxy"].ToString()))) return false;

        var source = request.Headers.Origin.ToString();
        if (source.Length > 0 && source != origin) return false;
        return HttpMethods.IsGet(request.Method) ||
            (HttpMethods.IsPost(request.Method) && source == origin && request.Headers["X-Trial-Action"] == "create");
    }
}
