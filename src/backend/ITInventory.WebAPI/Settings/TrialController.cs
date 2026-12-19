using ITInventory.Application.Settings;
using Microsoft.AspNetCore.Mvc;

namespace ITInventory.WebAPI.Settings;

public sealed record TrialResult(TrialDto? Trial);

[ApiController]
[Route("api/v1/trial")]
public sealed class TrialController(ReadTrial read, CreateTrial create) : ControllerBase
{
    [HttpGet]
    public async Task<TrialResult> GetAsync(CancellationToken cancellationToken) =>
        new(await read.ExecuteAsync(cancellationToken));

    [HttpPost]
    public async Task<TrialResult> PostAsync(CancellationToken cancellationToken) =>
        new(await create.ExecuteAsync(cancellationToken));
}
