using ITInventory.Application.Identity;

namespace ITInventory.WebAPI.Identity;

internal static class IdentityEndpoints
{
    public static void MapIdentity(this RouteGroupBuilder api)
    {
        api.MapPost("/identity/sign-in", StartAsync).RequireRateLimiting("sign-in")
            .Produces<SignInResponse>().ProducesProblem(401);
        api.MapPost("/identity/verification", VerifyAsync).RequireRateLimiting("verification")
            .Produces<SignInResponse>().ProducesProblem(401);
        api.MapGet("/identity/session", ReadAsync)
            .Produces<SessionResponse>().ProducesProblem(401);
        api.MapPost("/identity/sign-out", SignOutAsync).Produces(204);
    }

    private static async Task<IResult> StartAsync(SignInRequest request, SignIn signIn, ManageSession sessions,
        HttpContext context, CancellationToken cancellationToken)
    {
        if (request.Account is not { Length: > 0 and <= 256 } || request.Password is not { Length: > 0 and <= 1024 })
            return SyntheticAccess.Error(context, 401, "sign_in_failed");

        var result = await signIn.StartAsync(request.Account, request.Password, cancellationToken);
        if (result is { Session: null, Challenge: null })
            return SyntheticAccess.Error(context, 401, "sign_in_failed");

        await sessions.RevokeAsync(context.Request.Cookies[SyntheticAccess.SessionCookie], cancellationToken);
        context.Response.Cookies.Delete(SyntheticAccess.SessionCookie, SyntheticAccess.Cookie());
        return Establish(context, result);
    }

    private static async Task<IResult> VerifyAsync(VerificationRequest request, SignIn signIn,
        HttpContext context, CancellationToken cancellationToken) =>
        Establish(context, await signIn.VerifyAsync(context.Request.Cookies[SyntheticAccess.ChallengeCookie],
            request.Code ?? "", cancellationToken));

    private static IResult Establish(HttpContext context, SignInResult result)
    {
        if (result.Challenge is { } challenge)
        {
            context.Response.Cookies.Append(SyntheticAccess.ChallengeCookie, challenge, SyntheticAccess.Cookie(TimeSpan.FromMinutes(5)));
            return Results.Ok(new SignInResponse(true));
        }
        if (result.Session is not { } session)
            return SyntheticAccess.Error(context, 401, "sign_in_failed");

        context.Response.Cookies.Delete(SyntheticAccess.ChallengeCookie, SyntheticAccess.Cookie());
        context.Response.Cookies.Append(SyntheticAccess.SessionCookie, session, SyntheticAccess.Cookie());
        return Results.Ok(new SignInResponse(false));
    }

    private static async Task<IResult> ReadAsync(HttpContext context, ManageSession sessions, CancellationToken cancellationToken)
    {
        var result = await sessions.ReadAsync(context.Request.Cookies[SyntheticAccess.SessionCookie], cancellationToken);
        return result.Scope is null ? SessionError(context, result) : Results.Ok(new SessionResponse(result.Scope.CanReadInventory));
    }

    internal static IResult SessionError(HttpContext context, SessionResult result)
    {
        context.Response.Cookies.Delete(SyntheticAccess.SessionCookie, SyntheticAccess.Cookie());
        return SyntheticAccess.Error(context, 401, result.Expired ? "session_expired" : "session_required");
    }

    private static async Task<IResult> SignOutAsync(HttpContext context, ManageSession sessions, CancellationToken cancellationToken)
    {
        await sessions.RevokeAsync(context.Request.Cookies[SyntheticAccess.SessionCookie], cancellationToken);
        context.Response.Cookies.Delete(SyntheticAccess.SessionCookie, SyntheticAccess.Cookie());
        context.Response.Cookies.Delete(SyntheticAccess.ChallengeCookie, SyntheticAccess.Cookie());
        return Results.NoContent();
    }

    internal sealed record SignInRequest(string? Account, string? Password);
    internal sealed record VerificationRequest(string? Code);
    internal sealed record SignInResponse(bool RequiresVerification);
    internal sealed record SessionResponse(bool CanReadInventory);
}
