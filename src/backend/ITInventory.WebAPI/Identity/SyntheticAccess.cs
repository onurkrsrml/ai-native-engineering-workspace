using System.Security.Cryptography;
using System.Text;

namespace ITInventory.WebAPI.Identity;

internal sealed class SyntheticAccess(IHostEnvironment environment, IConfiguration config)
{
    public const string SessionCookie = "__Host-inventory-session";
    public const string ChallengeCookie = "__Host-inventory-challenge";

    public bool Allows(HttpRequest request)
    {
        var expectedKey = config["Trial:ProxyKey"];
        var origin = config["Trial:Origin"];
        if (!environment.IsDevelopment() || !config.GetValue<bool>("SyntheticAccess:Enabled") ||
            expectedKey is not { Length: >= 32 } || !request.IsHttps ||
            !Uri.TryCreate(origin, UriKind.Absolute, out var site) || site.Scheme != "https" ||
            site.Host != "127.0.0.1" || origin != $"https://{request.Host}" ||
            request.Headers.ContainsKey("Forwarded") ||
            request.Headers.Keys.Any(key => key.StartsWith("X-Forwarded-", StringComparison.OrdinalIgnoreCase)))
            return false;

        if (!CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(expectedKey),
            Encoding.UTF8.GetBytes(request.Headers["X-Trial-Proxy"].ToString())))
            return false;

        var source = request.Headers.Origin.ToString();
        return HttpMethods.IsGet(request.Method)
            ? source.Length == 0 || source == origin
            : HttpMethods.IsPost(request.Method) && source == origin && request.Headers["X-Inventory-Action"] == "submit";
    }

    public static CookieOptions Cookie(TimeSpan? maxAge = null) => new()
    {
        HttpOnly = true,
        Secure = true,
        SameSite = SameSiteMode.Strict,
        Path = "/",
        MaxAge = maxAge
    };

    public static IResult Error(HttpContext context, int status, string code)
    {
        var title = code switch
        {
            "sign_in_failed" => "Giriş doğrulanamadı. Yeniden deneyin.",
            "session_expired" => "Oturumunuz sona erdi. Yeniden giriş yapın.",
            "session_required" => "Oturum açın.",
            "access_denied" => "Bu işlem için erişim izni yok.",
            "rate_limited" => "Çok fazla istek gönderildi.",
            _ => "Hizmete ulaşılamadı."
        };
        return Results.Problem(statusCode: status, title: title, extensions:
            new Dictionary<string, object?> { ["requestId"] = context.TraceIdentifier, ["code"] = code });
    }
}
