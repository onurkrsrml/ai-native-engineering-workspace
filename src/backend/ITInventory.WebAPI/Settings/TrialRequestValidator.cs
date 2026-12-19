using FluentValidation;
using Microsoft.AspNetCore.Http.Features;

namespace ITInventory.WebAPI.Settings;

public sealed class TrialRequestValidator : AbstractValidator<HttpRequest>
{
    public TrialRequestValidator()
    {
        RuleFor(x => x).Must(x => !x.QueryString.HasValue &&
            x.HttpContext.Features.Get<IHttpRequestBodyDetectionFeature>()?.CanHaveBody == false);
    }
}
