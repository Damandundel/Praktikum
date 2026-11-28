namespace Praktikum.Services.Positions.Dtos;

/// <summary>Пълни данни за една позиция.</summary>
public class PositionDetailsDto : PositionListItemDto
{
    public string Description { get; set; } = string.Empty;

    public string? OrganizationDescription { get; set; }

    public DateOnly PeriodStartDate { get; set; }

    public DateOnly PeriodEndDate { get; set; }

    /// <summary>Може ли в момента да се кандидатства (отворена, активен период, срокът не е изтекъл).</summary>
    public bool CanApply { get; set; }
}
