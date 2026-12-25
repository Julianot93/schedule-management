using edt_api.dtos;

namespace edt_api.services;

public interface IEdt
{
    Task<IEnumerable<EdtDto>> GetAllAsync(string id, DateOnly? startDate = null, DateOnly? endDate = null);
    Task<EdtDto?> GetByIdAsync(string id);
    Task<IEnumerable<EdtDto>> GetEdtByWeek(string id, string week);
    Task<IEnumerable<EdtDto>> GetTeacherScheduleAsync(string enseignantId, string? week = null);
    Task<EdtDto> AddAsync(CreateEdtDto dto);
    Task<bool> UpdateStatusAsync(string id);
    Task<bool> CancelAsync(string id);
    Task<bool> UpdateAsync(string id, UpdateEdtDto dto);
    Task<bool> DeleteAsync(string id);
    Task<bool> RestoreAsync(string id);
    Task<bool> PermanentDeleteAsync(string id);
    Task<IEnumerable<EdtDto>> GetDeletedAsync();

    Task<bool> CheckConflitAsync(CreateEdtDto dto);
    Task<string?> GetConflictMessageAsync(CreateEdtDto dto);
}