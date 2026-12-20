using ITInventory.Application.Settings;
using ITInventory.Infrastructure;
using ITInventory.Persistence;
using ITInventory.WebAPI;
using ITInventory.WebAPI.Settings;
using Microsoft.AspNetCore.OpenApi;
using Microsoft.OpenApi;
using Npgsql;
using Serilog;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSerilog(logger => logger.MinimumLevel.Fatal().WriteTo.Console());
builder.Services.AddControllers();
builder.Services.AddOpenApi("v1");
builder.Services.AddScoped<ReadTrial>().AddScoped<CreateTrial>().AddClock();
builder.Services.AddSingleton<LocalTrialPolicy>().AddSingleton<TrialRequestValidator>();
var connection = new NpgsqlConnectionStringBuilder(builder.Configuration.GetConnectionString("Trial") ?? "");
if (builder.Configuration["Trial:PasswordFile"] is { } file)
    connection.Password = File.ReadAllText(file).Trim();
builder.Services.AddTrialStorage(connection.ConnectionString);
var app = builder.Build();
app.UseExceptionHandler(branch => branch.Run(context => ProblemDetailsHandler.WriteAsync(context, 503)));
app.Use(async (context, next) =>
{
    context.Response.Headers.CacheControl = "no-store";
    if (!context.RequestServices.GetRequiredService<LocalTrialPolicy>().Allows(context.Request))
        await ProblemDetailsHandler.WriteAsync(context, 403);
    else if (!context.RequestServices.GetRequiredService<TrialRequestValidator>().Validate(context.Request).IsValid)
        await ProblemDetailsHandler.WriteAsync(context, 400);
    else
        await next(context);
});
app.MapControllers();
if (args is ["export", var output])
{
    await using var scope = app.Services.CreateAsyncScope();
    var provider = scope.ServiceProvider.GetRequiredKeyedService<IOpenApiDocumentProvider>("v1");
    var document = await provider.GetOpenApiDocumentAsync();
    document.Servers = [];
    await File.WriteAllTextAsync(output, await document.SerializeAsJsonAsync(OpenApiSpecVersion.OpenApi3_1));
    return;
}
await app.RunAsync();

public partial class Program;
