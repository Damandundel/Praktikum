namespace Praktikum.Services.Positions.Dtos;

/// <summary>Данни, въведени от работодателя при създаване или редакция на позиция.</summary>
public class PositionInputDto
{
    public string Title { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public int Capacity { get; set; } = 1;

    public int InternshipPeriodId { get; set; }
}
