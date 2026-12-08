using edt_api.dtos;

namespace edt_api.services;

public interface IPublication
{
    Task<IEnumerable<PublicationDto>> GetAllAsync();
    Task<PublicationDto?> GetByIdAsync(string id);
    Task<IEnumerable<PublicationDto>> GetPublishedAsync();
    Task<PublicationDto> CreateAsync(CreatePublicationDto dto);
    Task<bool> UpdateAsync(string id, UpdatePublicationDto dto);
    Task<bool> PublishAsync(string id);
    Task<bool> UnpublishAsync(string id);
    Task<bool> ArchiveAsync(string id);
    Task<bool> DeleteAsync(string id);
}
