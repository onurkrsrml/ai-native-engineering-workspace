using System.Threading.RateLimiting;
using ITInventory.Application.Asset;
using ITInventory.Application.Identity;
using ITInventory.WebAPI.Asset;
using ITInventory.WebAPI.Identity;
using Microsoft.AspNetCore.RateLimiting;
using ITInventory.Application.Settings;
using ITInventory.Infrastructure;
using ITInventory.Persistence;
using ITInventory.WebAPI;
using ITInventory.WebAPI.Settings;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.OpenApi;
using Microsoft.OpenApi;
using Npgsql;
using Serilog;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSerilog(logger => logger.MinimumLevel.Fatal().WriteTo.Console());
builder.Services.AddControllers();
builder.Services.AddOpenApi("v1");
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddScoped<ReadTrial>().AddScoped<CreateTrial>().AddClock();
builder.Services.AddSingleton<LocalTrialPolicy>().AddSingleton<TrialRequestValidator>();
builder.Services.AddScoped<SignIn>().AddScoped<ManageSession>().AddScoped<ReadInventoryPreview>();
builder.Services.AddSingleton<SyntheticAccess>();
builder.Services.AddRateLimiter(options =>
{
    options.OnRejected = (context, _) =>
        new ValueTask(SyntheticAccess.Error(context.HttpContext, 429, "rate_limited").ExecuteAsync(context.HttpContext));
    foreach (var endpoint in new[] { "sign-in", "verification" })
        options.AddFixedWindowLimiter(endpoint, limiter =>
        {
            limiter.PermitLimit = 30;
            limiter.Window = TimeSpan.FromMinutes(1);
        });
});
var connection = new NpgsqlConnectionStringBuilder(builder.Configuration.GetConnectionString("Trial") ?? "");
if (builder.Configuration["Trial:PasswordFile"] is { } file)
    connection.Password = File.ReadAllText(file).Trim();
builder.Services.AddTrialStorage(connection.ConnectionString);
builder.Services.AddSyntheticStorage(connection.ConnectionString);
var app = builder.Build();
app.UseExceptionHandler(branch => branch.Run(context => ProblemDetailsHandler.WriteAsync(context, 503)));
app.UseRouting();
app.Use(async (context, next) =>
{
    context.Response.Headers.CacheControl = "no-store";
    var endpoint = context.GetEndpoint();
    if (endpoint?.Metadata.GetMetadata<SyntheticEndpoint>() is not null &&
        !context.RequestServices.GetRequiredService<SyntheticAccess>().Allows(context.Request))
    {
        await SyntheticAccess.Error(context, 403, "access_denied").ExecuteAsync(context);
        return;
    }

    if (endpoint?.Metadata.GetMetadata<ControllerActionDescriptor>()?.ControllerTypeInfo.AsType() != typeof(TrialController))
    {
        await next(context);
        return;
    }

    if (!context.RequestServices.GetRequiredService<LocalTrialPolicy>().Allows(context.Request))
        await ProblemDetailsHandler.WriteAsync(context, 403);
    else if (!context.RequestServices.GetRequiredService<TrialRequestValidator>().Validate(context.Request).IsValid)
        await ProblemDetailsHandler.WriteAsync(context, 400);
    else
        await next(context);
});
app.UseRateLimiter();
app.MapControllers();
var synthetic = app.MapGroup("/api/v1").WithMetadata(new SyntheticEndpoint());
synthetic.MapIdentity();
synthetic.MapInventory();
if (args is ["export", var output])
{
    // Sunucu başlatmadan, export işleminin API Explorer'ına rotaları aktar.
    ((IApplicationBuilder)app).UseEndpoints(_ => { });
    await using var scope = app.Services.CreateAsyncScope();
    var provider = scope.ServiceProvider.GetRequiredKeyedService<IOpenApiDocumentProvider>("v1");
    var document = await provider.GetOpenApiDocumentAsync();
    document.Servers = [];
    await File.WriteAllTextAsync(output, await document.SerializeAsJsonAsync(OpenApiSpecVersion.OpenApi3_1));
    return;
}
if (app.Environment.IsDevelopment() && app.Configuration.GetValue<bool>("SyntheticAccess:Enabled"))
{
    await using var scope = app.Services.CreateAsyncScope();
    var secretsFile = app.Configuration["SyntheticAccess:SecretsFile"]
        ?? throw new InvalidOperationException("Sentetik kimlik dosyası yapılandırılmadı.");
    await scope.ServiceProvider.GetRequiredService<ISyntheticIdentitySeed>().InitializeAsync(secretsFile, app.Lifetime.ApplicationStopping);
}
await app.RunAsync();

public partial class Program;

internal sealed class SyntheticEndpoint;
