using edt_api.dtos;

namespace edt_api.services;

public interface IMatiere
{
    Task<IEnumerable<MatiereDto>> GetAllAsync();
    Task<IEnumerable<MatiereDto>> GetSubjectAsync();
    Task<MatiereDto?> GetByIdAsync(string id);
    Task<MatiereDto> AddAsync(CreateMatiereDto dto);
    Task<bool> UpdateAsync(string id, UpdateMatiereDto dto);
    Task<bool> DeleteAsync(string id);
    Task<bool> RestoreAsync(string id);
    Task<bool> PermanentDeleteAsync(string id);
    Task<IEnumerable<MatiereDto>> GetDeletedAsync();
}