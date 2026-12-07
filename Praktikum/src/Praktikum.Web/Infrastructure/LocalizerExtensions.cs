using System.Text.RegularExpressions;
using Microsoft.Extensions.Localization;

namespace Praktikum.Web.Infrastructure;

public static partial class LocalizerExtensions
{
    /// <summary>
    /// Превежда съобщение, което идва от услуга или от Identity (те връщат текст на български).
    /// Ако текстът съдържа число (например „...одобрените ученици (3).“), търси ключ с {0} на мястото му.
    /// Ако превод няма, връща оригиналния текст.
    /// </summary>
    public static string Translate(this IStringLocalizer localizer, string text)
    {
        var direct = localizer[text];
        if (!direct.ResourceNotFound)
        {
            return direct.Value;
        }

        var number = NumberRegex().Match(text);
        if (number.Success)
        {
            var key = text.Remove(number.Index, number.Length).Insert(number.Index, "{0}");
            var formatted = localizer[key, number.Value];
            if (!formatted.ResourceNotFound)
            {
                return formatted.Value;
            }
        }

        return text;
    }

    [GeneratedRegex(@"\d+")]
    private static partial Regex NumberRegex();
}
