using ITInventory.Application.Settings;
using ITInventory.Persistence.Settings;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ITInventory.Persistence;

public static class DependencyInjection
{
    public static IServiceCollection AddTrialStorage(this IServiceCollection services, string connection) =>
        services.AddDbContext<TrialDbContext>(options => options.UseNpgsql(connection))
            .AddScoped<ITrialStore, TrialStore>();
}
