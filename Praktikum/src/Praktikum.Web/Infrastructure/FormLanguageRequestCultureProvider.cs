using Microsoft.AspNetCore.Localization;

namespace Praktikum.Web.Infrastructure;

/// <summary>
/// Езикът, избран в самата форма за вход или регистрация (поле „Language“).
/// Прилага се още преди обработката на формата, така че и съобщенията за грешка
/// при проверката на полетата са на избрания език.
/// </summary>
public sealed class FormLanguageRequestCultureProvider : RequestCultureProvider
{
    private static readonly PathString[] Paths = { "/Account/Login", "/Account/Register" };

    public override async Task<ProviderCultureResult?> DetermineProviderCultureResult(HttpContext httpContext)
    {
        var request = httpContext.Request;
        if (!HttpMethods.IsPost(request.Method)
            || !request.HasFormContentType
            || !Paths.Any(path => request.Path.Equals(path, StringComparison.OrdinalIgnoreCase)))
        {
            return null;
        }

        var form = await request.ReadFormAsync(httpContext.RequestAborted);
        var language = form["Language"].ToString();

        return Languages.IsSupported(language) ? new ProviderCultureResult(language) : null;
    }
}
