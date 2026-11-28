
using Praktikum.Services.Periods.Dtos;
using Praktikum.Services.Positions.Dtos;

namespace Praktikum.Web.ViewModels.Positions;

/// <summary>Списък с позиции и филтрите му.</summary>
public class PositionIndexViewModel
{
    public int? PeriodId { get; set; }

    public string? Search { get; set; }

    public IReadOnlyList<PeriodOptionDto> Periods { get; set; } = Array.Empty<PeriodOptionDto>();

    public IReadOnlyList<PositionListItemDto> Positions { get; set; } = Array.Empty<PositionListItemDto>();
}
