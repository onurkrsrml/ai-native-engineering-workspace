using ITInventory.Application.Asset;
using ITInventory.Application.Identity;
using ITInventory.WebAPI.Identity;

namespace ITInventory.WebAPI.Asset;

internal static class InventoryEndpoints
{
    public static void MapInventory(this RouteGroupBuilder api) =>
        api.MapGet("/inventory-preview", ReadAsync).Produces<InventoryPreview>().ProducesProblem(401).ProducesProblem(403);

    private static async Task<IResult> ReadAsync(Guid? orgId, HttpContext context,
        ManageSession sessions, ReadInventoryPreview inventory, CancellationToken cancellationToken)
    {
        var session = await sessions.ReadAsync(context.Request.Cookies[SyntheticAccess.SessionCookie], cancellationToken);
        if (session.Scope is not { } scope) return IdentityEndpoints.SessionError(context, session);
        var preview = await inventory.ExecuteAsync(scope, orgId, cancellationToken);
        return preview is null ? SyntheticAccess.Error(context, 403, "access_denied") : Results.Ok(preview);
    }
}
