namespace Praktikum.Services.Positions.Dtos;

/// <summary>Позиция в списък (само нужните за показване полета).</summary>
public class PositionListItemDto
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string OrganizationName { get; set; } = string.Empty;

    public string PeriodName { get; set; } = string.Empty;

    public DateOnly ApplicationDeadline { get; set; }

    public int Capacity { get; set; }

    /// <summary>Свободни места = капацитет минус одобрените кандидатури.</summary>
    public int FreeSpots { get; set; }

    public int ApplicationsCount { get; set; }

    public bool IsOpen { get; set; }
}
