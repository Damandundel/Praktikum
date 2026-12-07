using System.Globalization;
using Microsoft.AspNetCore.Localization;

namespace Praktikum.Web.Infrastructure;

/// <summary>Поддържаните езици на интерфейса и бисквитката, в която се пази изборът.</summary>
public static class Languages
{
    public const string Default = "bg";

    public static readonly IReadOnlyList<LanguageOption> All = new[]
    {
        new LanguageOption("bg", "Български", "България"),
        new LanguageOption("en", "English", "United Kingdom"),
        new LanguageOption("de", "Deutsch", "Deutschland"),
    };

    public static IReadOnlyList<CultureInfo> Cultures { get; } =
        All.Select(language => new CultureInfo(language.Code)).ToArray();

    public static bool IsSupported(string? code) =>
        code is not null && All.Any(language => language.Code == code);

    /// <summary>Двубуквеният код на текущия език на интерфейса (bg, en или de).</summary>
    public static string Current => CultureInfo.CurrentUICulture.TwoLetterISOLanguageName;

    /// <summary>
    /// Записва избрания език за една година. Бисквитката е само за интерфейса и не съдържа лични данни.
    /// Форматът на числата и датите във формите остава общ (виж Program.cs).
    /// </summary>
    public static void Remember(HttpResponse response, string code)
    {
        if (!IsSupported(code))
        {
            return;
        }

        response.Cookies.Append(
            CookieRequestCultureProvider.DefaultCookieName,
            CookieRequestCultureProvider.MakeCookieValue(new RequestCulture(code)),
            new CookieOptions
            {
                Expires = DateTimeOffset.UtcNow.AddYears(1),
                IsEssential = true,
                HttpOnly = true,
                Secure = true,
                SameSite = SameSiteMode.Lax,
            });
    }
}
