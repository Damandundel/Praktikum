using Praktikum.Common;
using Praktikum.Services.Periods.Dtos;
using Praktikum.Services.Positions.Dtos;

namespace Praktikum.Services.Positions;

/// <summary>Стажантски позиции: разглеждане от учениците и управление от работодателите.</summary>
public interface IPositionService
{
    /// <summary>Позиции, за които в момента може да се кандидатства (по период и/или ключова дума).</summary>
    Task<IReadOnlyList<PositionListItemDto>> GetOpenAsync(int? periodId, string? search);

    Task<PositionDetailsDto?> GetDetailsAsync(int id);

    Task<IReadOnlyList<PositionListItemDto>> GetByOrganizationAsync(int organizationId);

    Task<IReadOnlyList<PeriodOptionDto>> GetActivePeriodsAsync();

    /// <summary>Данни за формата за редакция. Връща null, ако позицията не е на тази организация.</summary>
    Task<PositionInputDto?> GetInputAsync(int organizationId, int id);

    Task<Result<int>> CreateAsync(int organizationId, PositionInputDto input);

    Task<Result> UpdateAsync(int organizationId, int id, PositionInputDto input);

    Task<Result> SetOpenAsync(int organizationId, int id, bool isOpen);

    Task<Result> DeleteAsync(int organizationId, int id);
}
