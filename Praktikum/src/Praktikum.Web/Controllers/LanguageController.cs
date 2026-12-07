using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Praktikum.Web.Infrastructure;

namespace Praktikum.Web.Controllers;

/// <summary>Смяна на езика на интерфейса (достъпна и без вход, например на страницата за вход).</summary>
[AllowAnonymous]
public class LanguageController : Controller
{
    [HttpPost]
    public IActionResult Set(string language, string? returnUrl)
    {
        Languages.Remember(Response, language);

        return !string.IsNullOrEmpty(returnUrl) && Url.IsLocalUrl(returnUrl)
            ? LocalRedirect(returnUrl)
            : RedirectToAction("Index", "Home");
    }
}
