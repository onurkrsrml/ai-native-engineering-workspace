using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace ITInventory.Persistence.Identity;

internal sealed class AccessUser : IdentityUser<Guid>
{
    public Guid OrgId { get; set; }
    public bool CanReadInventory { get; set; }
    public string? ChallengeHash { get; set; }
    public DateTimeOffset? ChallengeExpires { get; set; }
}

internal sealed class AccessSession
{
    public required string TokenHash { get; init; }
    public Guid UserId { get; init; }
    public Guid OrgId { get; init; }
    public DateTimeOffset Started { get; init; }
    public DateTimeOffset LastSeen { get; set; }
    public bool Revoked { get; set; }
    public bool Expired { get; set; }
}

internal sealed class IdentityDbContext(DbContextOptions<IdentityDbContext> options)
    : IdentityUserContext<AccessUser, Guid>(options)
{
    public DbSet<AccessSession> Sessions => Set<AccessSession>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        base.OnModelCreating(model);
        model.Entity<AccessUser>().ToTable("users", "identity");
        model.Entity<IdentityUserToken<Guid>>().ToTable("user_tokens", "identity");
        model.Entity<IdentityUserClaim<Guid>>().ToTable("user_claims", "identity");
        model.Entity<IdentityUserLogin<Guid>>().ToTable("user_logins", "identity");
        model.Entity<AccessSession>().ToTable("sessions", "identity").HasKey(session => session.TokenHash);
        foreach (var entity in model.Model.GetEntityTypes())
            foreach (var property in entity.GetProperties())
                property.SetColumnName(JsonNamingPolicy.SnakeCaseLower.ConvertName(property.Name));
    }
}
