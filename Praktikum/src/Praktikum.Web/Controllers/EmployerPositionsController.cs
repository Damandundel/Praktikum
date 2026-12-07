using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Localization;
using Praktikum.Common;
using Praktikum.Services.Positions;
using Praktikum.Web.Infrastructure;
using Praktikum.Web.ViewModels.Positions;

namespace Praktikum.Web.Controllers;

/// <summary>Управление на позициите на собствената организация (само работодател).</summary>
[Authorize(Roles = GlobalConstants.Roles.Employer)]
[Route("employer/positions")]
public class EmployerPositionsController : Controller
{
    private readonly IPositionService _positionService;
    private readonly IStringLocalizer<SharedResource> _localizer;

    public EmployerPositionsController(IPositionService positionService, IStringLocalizer<SharedResource> localizer)
    {
        _positionService = positionService;
        _localizer = localizer;
    }

    [HttpGet("")]
    public async Task<IActionResult> Index()
    {
        if (User.GetOrganizationId() is not { } organizationId)
        {
            return Forbid();
        }

        return View(await _positionService.GetByOrganizationAsync(organizationId));
    }

    [HttpGet("create")]
    public async Task<IActionResult> Create()
    {
        return View("Form", await BuildFormAsync(new PositionFormViewModel()));
    }

    [HttpPost("create")]
    public async Task<IActionResult> Create(PositionFormViewModel model)
    {
        if (User.GetOrganizationId() is not { } organizationId)
        {
            return Forbid();
        }

        if (!ModelState.IsValid)
        {
            return View("Form", await BuildFormAsync(model));
        }

        var result = await _positionService.CreateAsync(organizationId, model.ToInput());

        if (result.Failed)
        {
            ModelState.AddModelError(string.Empty, _localizer.Translate(result.Error));
            return View("Form", await BuildFormAsync(model));
        }

        TempData["Success"] = _localizer["Позицията е създадена."].Value;
        return RedirectToAction(nameof(Index));
    }

    [HttpGet("edit/{id:int}")]
    public async Task<IActionResult> Edit(int id)
    {
        if (User.GetOrganizationId() is not { } organizationId)
        {
            return Forbid();
        }

        var input = await _positionService.GetInputAsync(organizationId, id);
        if (input is null)
        {
            return NotFound();
        }

        var model = new PositionFormViewModel
        {
            Title = input.Title,
            Description = input.Description,
            Capacity = input.Capacity,
            InternshipPeriodId = input.InternshipPeriodId,
        };

        return View("Form", await BuildFormAsync(model));
    }

    [HttpPost("edit/{id:int}")]
    public async Task<IActionResult> Edit(int id, PositionFormViewModel model)
    {
        if (User.GetOrganizationId() is not { } organizationId)
        {
            return Forbid();
        }

        if (!ModelState.IsValid)
        {
            return View("Form", await BuildFormAsync(model));
        }

        var result = await _positionService.UpdateAsync(organizationId, id, model.ToInput());

        if (result.Failed)
        {
            ModelState.AddModelError(string.Empty, _localizer.Translate(result.Error));
            return View("Form", await BuildFormAsync(model));
        }

        TempData["Success"] = _localizer["Промените са запазени."].Value;
        return RedirectToAction(nameof(Index));
    }

    [HttpPost("toggle/{id:int}")]
    public async Task<IActionResult> Toggle(int id, bool open)
    {
        if (User.GetOrganizationId() is not { } organizationId)
        {
            return Forbid();
        }

        await RunAsync(
            () => _positionService.SetOpenAsync(organizationId, id, open),
            open ? "Позицията е отворена за кандидатури." : "Позицията е затворена за нови кандидатури.");

        return RedirectToAction(nameof(Index));
    }

    [HttpPost("delete/{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        if (User.GetOrganizationId() is not { } organizationId)
        {
            return Forbid();
        }

        await RunAsync(() => _positionService.DeleteAsync(organizationId, id), "Позицията е изтрита.");
        return RedirectToAction(nameof(Index));
    }

    private async Task<PositionFormViewModel> BuildFormAsync(PositionFormViewModel model)
    {
        model.Periods = await _positionService.GetActivePeriodsAsync();
        return model;
    }

    /// <summary>Изпълнява действие и показва резултата му като съобщение за потребителя.</summary>
    private async Task RunAsync(Func<Task<Result>> action, string successMessage)
    {
        var result = await action();
        if (result.Failed)
        {
            TempData["Error"] = _localizer.Translate(result.Error);
        }
        else
        {
            TempData["Success"] = _localizer[successMessage].Value;
        }
    }
}
