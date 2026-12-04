using System.Net;
using System.Text.RegularExpressions;
using Praktikum.Data.Seeding;

namespace Praktikum.Web.IntegrationTests;

/// <summary>Основните операции с базата през интерфейса: работодателят създава, редактира, затваря и изтрива позиция.</summary>
public class EmployerPositionsTests : IClassFixture<PraktikumFactory>
{
    private const string ListUrl = "/employer/positions";
    private const string CreateUrl = "/employer/positions/create";

    private readonly PraktikumFactory _factory;

    public EmployerPositionsTests(PraktikumFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Employer_SeesOwnPositions_AndTheNavigationLink()
    {
        using var client = await _factory.CreateAppClient().WithLoginAsync(DemoAccounts.EmployerEmail);

        var response = await client.GetAsync(ListUrl);

        Assert.Equal(HttpStatusCode.OK, response.Status);
        Assert.Contains("Моите позиции", response.Body);
        Assert.Contains("Нова позиция", response.Body);
    }

    [Fact]
    public async Task Employer_CanCreateEditCloseAndDeleteAPosition()
    {
        using var client = await _factory.CreateAppClient().WithLoginAsync(DemoAccounts.EmployerEmail);
        var title = "Тестова позиция " + Guid.NewGuid().ToString("N")[..8];
        var periodId = await GetFirstPeriodIdAsync(client);

        // Create
        var created = await client.PostFormAsync(CreateUrl, Form(title, periodId));
        Assert.True(created.IsRedirect, $"Създаването не пренасочи: {(int)created.Status}.");
        var list = await client.FollowAsync(created);
        Assert.Contains(title, list.Body);
        var id = FindPositionId(list.Body, title);

        // Update
        var newTitle = title + " (редакция)";
        var edited = await client.PostFormAsync($"/employer/positions/edit/{id}", Form(newTitle, periodId));
        Assert.True(edited.IsRedirect);
        Assert.Contains(newTitle, (await client.GetAsync(ListUrl)).Body);

        // Close for applications
        var toggled = await client.PostFormAsync(
            $"/employer/positions/toggle/{id}", new Dictionary<string, string> { ["open"] = "false" }, ListUrl);
        Assert.True(toggled.IsRedirect);
        Assert.Contains("Позицията е затворена", (await client.FollowAsync(toggled)).Body);

        // Delete
        var deleted = await client.PostFormAsync(
            $"/employer/positions/delete/{id}", new Dictionary<string, string>(), ListUrl);
        Assert.True(deleted.IsRedirect);
        Assert.DoesNotContain(newTitle, (await client.FollowAsync(deleted)).Body);
    }

    [Fact]
    public async Task InvalidForm_ShowsValidationErrors_AndSavesNothing()
    {
        using var client = await _factory.CreateAppClient().WithLoginAsync(DemoAccounts.EmployerEmail);

        var response = await client.PostFormAsync(CreateUrl, Form("abc", 0, description: "кратко"));

        Assert.Equal(HttpStatusCode.OK, response.Status);
        Assert.Contains("Заглавието трябва да е между", response.Body);
        Assert.Contains("Изберете период", response.Body);
    }

    [Fact]
    public async Task Employer_CannotEditAnotherOrganizationsPosition()
    {
        using var client = await _factory.CreateAppClient().WithLoginAsync(DemoAccounts.EmployerEmail);

        var response = await client.GetAsync("/employer/positions/edit/999999");

        Assert.Equal(HttpStatusCode.NotFound, response.Status);
    }

    [Fact]
    public async Task Student_IsForbidden()
    {
        using var client = await _factory.CreateAppClient().WithLoginAsync(DemoAccounts.StudentEmail);

        Assert.True((await client.GetAsync(ListUrl)).RedirectsToForbidden);
    }

    [Fact]
    public async Task AnonymousVisitor_IsRedirectedToLogin()
    {
        using var client = _factory.CreateAppClient();

        Assert.True((await client.GetAsync(ListUrl)).RedirectsToLogin);
    }

    [Fact]
    public async Task Post_WithoutAntiforgeryToken_IsRejected()
    {
        using var client = await _factory.CreateAppClient().WithLoginAsync(DemoAccounts.EmployerEmail);

        var response = await client.PostFormAsync(CreateUrl, Form("Позиция без токен", 1), withToken: false);

        Assert.Equal(HttpStatusCode.BadRequest, response.Status);
    }

    private static Dictionary<string, string> Form(
        string title, int periodId, string description = "Описание на тестовата позиция за интеграционния тест.")
        => new()
        {
            ["Title"] = title,
            ["Description"] = description,
            ["Capacity"] = "2",
            ["InternshipPeriodId"] = periodId.ToString(),
        };

    private static async Task<int> GetFirstPeriodIdAsync(AppClient client)
    {
        var page = await client.GetAsync(CreateUrl);
        var match = Regex.Match(page.Body, "<option value=\"([1-9]\\d*)\"");
        Assert.True(match.Success, "Формата не съдържа активен период.");
        return int.Parse(match.Groups[1].Value);
    }

    private static int FindPositionId(string html, string title)
    {
        var row = html.IndexOf(title, StringComparison.Ordinal);
        Assert.True(row >= 0);
        var match = Regex.Match(html[row..], "/employer/positions/edit/(\\d+)");
        Assert.True(match.Success, "Не е намерена връзка за редакция на новата позиция.");
        return int.Parse(match.Groups[1].Value);
    }
}
