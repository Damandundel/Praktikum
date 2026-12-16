using System.Net;
using Microsoft.AspNetCore.Mvc.Testing;
using Praktikum.Data.Seeding;

namespace Praktikum.Web.IntegrationTests;

/// <summary>Езикът на интерфейса: по подразбиране български, избор при вход и бърза смяна от лентата.</summary>
public class LocalizationTests : IClassFixture<PraktikumFactory>
{
    private const string CultureCookie = ".AspNetCore.Culture";

    private readonly PraktikumFactory _factory;

    public LocalizationTests(PraktikumFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task DefaultLanguage_IsBulgarian_AndTheLoginFormOffersEveryCountry()
    {
        using var client = _factory.CreateAppClient();

        var response = await client.GetAsync("/Account/Login");

        Assert.Contains("<html lang=\"bg\"", response.Body);
        Assert.Contains("Държава и език", response.Body);
        Assert.Contains("България", response.Body);
        Assert.Contains("United Kingdom", response.Body);
        Assert.Contains("Deutschland", response.Body);
    }

    [Fact]
    public async Task LanguageChosenAtSignIn_IsRemembered_ForTheNextPages()
    {
        using var client = _factory.CreateAppClient();

        var login = await client.PostFormAsync("/Account/Login", new Dictionary<string, string>
        {
            ["Email"] = DemoAccounts.StudentEmail,
            ["Password"] = DemoAccounts.Password,
            ["Language"] = "en",
        });

        Assert.True(login.IsRedirect);
        var cookie = login.Raw.Headers.GetValues("Set-Cookie").Single(c => c.StartsWith(CultureCookie, StringComparison.Ordinal));
        Assert.Contains("uic%3Den", cookie);
        Assert.Contains("<html lang=\"en\"", (await client.GetAsync("/")).Body);
    }

    [Fact]
    public async Task ErrorAtSignIn_IsShownInTheChosenLanguage()
    {
        using var client = _factory.CreateAppClient();

        var response = await client.PostFormAsync("/Account/Login", new Dictionary<string, string>
        {
            ["Email"] = DemoAccounts.StudentEmail,
            ["Password"] = "wrong-password",
            ["Language"] = "de",
        });

        Assert.Equal(HttpStatusCode.OK, response.Status);
        Assert.Contains("Falsche E-Mail-Adresse oder falsches Passwort.", response.Body);
    }

    [Fact]
    public async Task LanguageSwitch_ChangesTheLanguage_AndReturnsToTheSamePage()
    {
        using var client = _factory.CreateAppClient();

        var response = await client.PostFormAsync(
            "/Language/Set",
            new Dictionary<string, string> { ["language"] = "de", ["returnUrl"] = "/Account/Register" },
            tokenPage: "/Account/Login");

        Assert.True(response.IsRedirect);
        Assert.Equal("/Account/Register", response.Location);
        Assert.Contains("<html lang=\"de\"", (await client.FollowAsync(response)).Body);
    }

    [Fact]
    public async Task LanguageSwitch_DoesNotRedirectToAnotherSite()
    {
        using var client = _factory.CreateAppClient();

        var response = await client.PostFormAsync(
            "/Language/Set",
            new Dictionary<string, string> { ["language"] = "en", ["returnUrl"] = "https://evil.example" },
            tokenPage: "/Account/Login");

        Assert.True(response.IsRedirect);
        Assert.DoesNotContain("evil.example", response.Location);
    }

    [Fact]
    public async Task FrontPageNewspaper_GetsItsHeadlineInTheChosenLanguage()
    {
        using var client = _factory.CreateAppClient();

        var body = WebUtility.HtmlDecode((await client.GetAsync("/?ui-culture=en")).Body);

        Assert.Contains("\"headline\":\"{0} starts a first internship\"", body);
        Assert.Contains("landing.js", body);
    }

    [Fact]
    public async Task UnsupportedLanguage_IsIgnored()
    {
        using var client = _factory.CreateAppClient();

        var response = await client.PostFormAsync(
            "/Language/Set",
            new Dictionary<string, string> { ["language"] = "xx", ["returnUrl"] = "/" },
            tokenPage: "/Account/Login");

        Assert.False(response.Raw.Headers.TryGetValues("Set-Cookie", out var cookies)
            && cookies.Any(c => c.StartsWith(CultureCookie, StringComparison.Ordinal)));
    }

    [Fact]
    public async Task BrowserLanguage_IsUsed_WhenNothingIsChosen()
    {
        using var client = _factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            BaseAddress = new Uri("https://localhost"),
        });
        client.DefaultRequestHeaders.AcceptLanguage.ParseAdd("de-AT");

        var body = await client.GetStringAsync("/Account/Login");

        Assert.Contains("<html lang=\"de\"", body);
    }
}
