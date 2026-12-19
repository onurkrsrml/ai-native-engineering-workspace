namespace ITInventory.WebAPI;

public static class ProblemDetailsHandler
{
    public static Task WriteAsync(HttpContext context, int status)
    {
        var title = status switch
        {
            400 => "Bu işlem girdi kabul etmiyor.",
            403 => "Bu işlem için erişim izni yok.",
            429 => "Çok fazla istek gönderildi.",
            _ => "Hizmete ulaşılamadı."
        };
        return Results.Problem(statusCode: status, title: title, extensions:
            new Dictionary<string, object?> { ["requestId"] = context.TraceIdentifier, ["code"] = $"trial_{status}" })
            .ExecuteAsync(context);
    }
}
