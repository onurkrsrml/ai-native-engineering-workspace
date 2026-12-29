using ITInventory.Application.Asset;
using ITInventory.Application.Identity;
using ITInventory.Domain.Identity;
using ITInventory.Domain.Settings;
using ITInventory.Application.Settings;
using NetArchTest.Rules;

namespace ITInventory.Tests;

public class ArchitectureTests
{
    [Fact]
    public void AssetStorageDoesNotDependOnIdentityStorage()
    {
        var types = Types.InAssembly(typeof(ITInventory.Persistence.DependencyInjection).Assembly)
            .That().ResideInNamespace("ITInventory.Persistence.Asset");
        Assert.NotEmpty(types.GetTypes());
        Assert.True(types.ShouldNot().HaveDependencyOn("ITInventory.Persistence.Identity").GetResult().IsSuccessful);
    }

    [Theory]
    [InlineData(typeof(Trial))]
    [InlineData(typeof(CreateTrial))]
    [InlineData(typeof(SessionLifetime))]
    [InlineData(typeof(ManageSession))]
    [InlineData(typeof(ReadInventoryPreview))]
    public void CoreDoesNotDependOnAdapters(Type core)
    {
        var forbidden = new List<string> {
            "Microsoft.EntityFrameworkCore", "Npgsql", "Microsoft.AspNetCore", "System.Net.Http",
            "System.IO", "ITInventory.WebAPI", "ITInventory.Infrastructure", "ITInventory.Persistence" };
        if (core.Assembly == typeof(Trial).Assembly) forbidden.Add("ITInventory.Application");
        var types = Types.InAssembly(core.Assembly);
        Assert.NotEmpty(types.GetTypes());
        Assert.True(types.ShouldNot().HaveDependencyOnAny(forbidden.ToArray()).GetResult().IsSuccessful);
    }
}
