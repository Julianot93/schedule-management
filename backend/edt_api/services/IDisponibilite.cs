using edt_api.dtos;

namespace edt_api.services;

public interface IDisponibilite
{
    Task<IEnumerable<DispoDto>> GetAllAsync(string id, string week);
    Task<DispoDto?> GetByIdAsync(string id);
    Task<DispoDto> CreateAsync(CreateDispoDto dto);
    Task<bool> UpdateAsync(string id, UpdateDispoDto dto);
    Task<bool> DeleteAsync(string id);
    Task<bool> RestoreAsync(string id);
    Task<bool> PermanentDeleteAsync(string id);
    Task<IEnumerable<DispoDto>> GetDeletedAsync();
    Task<IEnumerable<TeacherDispoDto>> GetTeacherAsync(string enseignantId, string? week);
    Task<TeacherDispoDto> CreateTeacherAsync(string enseignantId, TeacherCreateDispoDto dto);
    Task<TeacherDispoDto?> UpdateTeacherAsync(string enseignantId, string id, TeacherCreateDispoDto dto);
    Task<bool> DeleteTeacherAsync(string enseignantId, string id);
}