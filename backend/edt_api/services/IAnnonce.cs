using edt_api.dtos;

namespace edt_api.services;

public interface IAnnonce
{
    Task<IEnumerable<AnnonceDto>> GetAllAsync(string? userId);
    Task<AnnoncePublishedResultDto> GetPublishedAsync(string? userId, string? search, string? type, int page, int limit);
    Task<AnnoncePublishedResultDto> GetPublishedForPortalAsync(string mentionNom, string niveauNom, string portalUserKey, string? search, string? type, int page, int limit);
    Task<AnnonceDto?> GetByIdAsync(string id, string? userId);
    Task<AnnonceDto> CreateAsync(CreateAnnonceDto dto, string? creatorUserId);
    Task<bool> UpdateAsync(string id, UpdateAnnonceDto dto);
    Task<bool> PublishAsync(string id);
    Task<bool> UnpublishAsync(string id);
    Task<bool> ArchiveAsync(string id);
    Task<int?> MarkViewedAsync(string id, string userId);
    Task<bool> DeleteAsync(string id);
}
