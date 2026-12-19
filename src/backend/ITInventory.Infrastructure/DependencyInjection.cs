using ITInventory.Infrastructure.Settings;
using Microsoft.Extensions.DependencyInjection;

namespace ITInventory.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddClock(this IServiceCollection services) =>
        services.AddSingleton<TimeProvider, SystemClock>();
}
