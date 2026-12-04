using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;
using Praktikum.Common;
using Praktikum.Services.Periods.Dtos;
using Praktikum.Services.Positions.Dtos;

namespace Praktikum.Web.ViewModels.Positions;

/// <summary>Форма за създаване и редакция на стажантска позиция (работодател).</summary>
public class PositionFormViewModel
{
    [Required(ErrorMessage = "Заглавието е задължително.")]
    [StringLength(GlobalConstants.Lengths.Title, MinimumLength = 5,
        ErrorMessage = "Заглавието трябва да е между {2} и {1} символа.")]
    [Display(Name = "Заглавие")]
    public string Title { get; set; } = string.Empty;

    [Required(ErrorMessage = "Описанието е задължително.")]
    [StringLength(GlobalConstants.Lengths.LongText, MinimumLength = 20,
        ErrorMessage = "Описанието трябва да е между {2} и {1} символа.")]
    [Display(Name = "Описание")]
    public string Description { get; set; } = string.Empty;

    [Required(ErrorMessage = "Капацитетът е задължителен.")]
    [Range(1, 50, ErrorMessage = "Капацитетът трябва да е между {1} и {2} ученици.")]
    [Display(Name = "Брой места")]
    public int Capacity { get; set; } = 1;

    [Range(1, int.MaxValue, ErrorMessage = "Изберете период.")]
    [Display(Name = "Период на практиката")]
    public int InternshipPeriodId { get; set; }

    /// <summary>Само за показване в падащия списък, не се получава от формата.</summary>
    [ValidateNever]
    public IReadOnlyList<PeriodOptionDto> Periods { get; set; } = Array.Empty<PeriodOptionDto>();

    public PositionInputDto ToInput() => new()
    {
        Title = Title,
        Description = Description,
        Capacity = Capacity,
        InternshipPeriodId = InternshipPeriodId,
    };
}
