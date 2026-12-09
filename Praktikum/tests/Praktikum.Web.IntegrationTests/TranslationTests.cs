using System.Text.RegularExpressions;
using System.Xml.Linq;

namespace Praktikum.Web.IntegrationTests;

/// <summary>
/// Преводите: всеки текст от изгледите има превод на английски и немски,
/// а страниците наистина се показват на избрания език.
/// </summary>
public partial class TranslationTests : IClassFixture<PraktikumFactory>
{
    private static readonly string WebProject = FindWebProject();

    private readonly PraktikumFactory _factory;

    public TranslationTests(PraktikumFactory factory)
    {
        _factory = factory;
    }

    public static TheoryData<string> Languages => new() { "en", "de" };

    [Theory]
    [MemberData(nameof(Languages))]
    public void EveryTextInTheViews_HasATranslation(string language)
    {
        var translations = LoadResx(language);

        var missing = Directory.GetFiles(Path.Combine(WebProject, "Views"), "*.cshtml", SearchOption.AllDirectories)
            .SelectMany(file => LocalizedKeyRegex().Matches(File.ReadAllText(file)).Select(m => m.Groups[1].Value))
            .Where(key => CyrillicRegex().IsMatch(key))
            .Distinct()
            .Where(key => !translations.ContainsKey(key))
            .ToList();

        Assert.True(missing.Count == 0, $"Липсват преводи ({language}): {string.Join(" | ", missing)}");
    }

    [Theory]
    [MemberData(nameof(Languages))]
    public void Translations_KeepTheSamePlaceholders_AndAreNotEmpty(string language)
    {
        foreach (var (key, value) in LoadResx(language))
        {
            Assert.False(string.IsNullOrWhiteSpace(value), $"Празен превод за „{key}“.");
            var expected = PlaceholderRegex().Matches(key).Select(m => m.Value).OrderBy(x => x);
            var actual = PlaceholderRegex().Matches(value).Select(m => m.Value).OrderBy(x => x);
            Assert.True(expected.SequenceEqual(actual), $"Различни {{0}} в превода на „{key}“ ({language}).");
        }
    }

    [Theory]
    [InlineData("en", "/", "Your first job")]
    [InlineData("de", "/", "Dein erster Job")]
    [InlineData("en", "/Account/Login", "Welcome back")]
    [InlineData("de", "/Account/Register", "Registrierung als Schüler")]
    [InlineData("de", "/Error/404", "Seite nicht gefunden")]
    public async Task Pages_AreShownInTheChosenLanguage(string language, string url, string expected)
    {
        using var client = _factory.CreateAppClient();
        await client.PostFormAsync(
            "/Language/Set",
            new Dictionary<string, string> { ["language"] = language, ["returnUrl"] = "/" },
            tokenPage: "/Account/Login");

        var response = await client.GetAsync(url);

        Assert.Contains(expected, response.Body);
    }

    [Fact]
    public async Task ValidationMessages_AreTranslated()
    {
        using var client = _factory.CreateAppClient();

        var response = await client.PostFormAsync("/Account/Register", new Dictionary<string, string>
        {
            ["Language"] = "de",
            ["FirstName"] = string.Empty,
        });

        Assert.Contains("Der Vorname ist erforderlich.", response.Body);
    }

    private static Dictionary<string, string> LoadResx(string language)
    {
        var path = Path.Combine(WebProject, "Resources", $"SharedResource.{language}.resx");
        return XDocument.Load(path).Root!.Elements("data")
            .ToDictionary(e => e.Attribute("name")!.Value, e => e.Element("value")!.Value);
    }

    private static string FindWebProject()
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);
        while (directory is not null && !File.Exists(Path.Combine(directory.FullName, "Praktikum.sln")))
        {
            directory = directory.Parent;
        }

        return Path.Combine(directory?.FullName ?? throw new InvalidOperationException("Praktikum.sln не е намерен."),
            "Praktikum", "src", "Praktikum.Web");
    }

    [GeneratedRegex("L\\[\"([^\"]+)\"")]
    private static partial Regex LocalizedKeyRegex();

    [GeneratedRegex("[А-Яа-я]")]
    private static partial Regex CyrillicRegex();

    [GeneratedRegex("\\{\\d+\\}")]
    private static partial Regex PlaceholderRegex();
}
