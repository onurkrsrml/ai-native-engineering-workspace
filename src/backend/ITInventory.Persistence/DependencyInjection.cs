using ITInventory.Application.Asset;
using ITInventory.Application.Identity;
using ITInventory.Persistence.Asset;
using ITInventory.Persistence.Identity;
using Microsoft.AspNetCore.Identity;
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

    public static IServiceCollection AddSyntheticStorage(this IServiceCollection services, string connection)
    {
        services.AddDbContext<IdentityDbContext>(options => options.UseNpgsql(connection));
        services.AddDbContext<AssetDbContext>(options => options.UseNpgsql(connection));
        services.AddIdentityCore<AccessUser>(options =>
        {
            options.Password.RequiredLength = 15;
            options.Password.RequireDigit = false;
            options.Password.RequireLowercase = false;
            options.Password.RequireUppercase = false;
            options.Password.RequireNonAlphanumeric = false;
        })
            .AddEntityFrameworkStores<IdentityDbContext>()
            .AddTokenProvider<AuthenticatorTokenProvider<AccessUser>>(TokenOptions.DefaultAuthenticatorProvider);
        return services.AddScoped<IIdentityAccessStore, IdentityAccessStore>()
            .AddScoped<ISyntheticIdentitySeed, SyntheticIdentitySeed>()
            .AddScoped<IInventoryPreviewStore, InventoryPreviewStore>();
    }
}
