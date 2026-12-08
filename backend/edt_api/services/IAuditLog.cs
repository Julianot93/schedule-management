using edt_api.dtos;
using edt_api.models;

namespace edt_api.services;

public interface IAuditLog
{
    Task<IEnumerable<AuditLogDto>> GetAllAsync();
    Task<PagedResult<AuditLogDto>> GetPagedAsync(int page, int pageSize, string? search = null);
    Task LogAsync(string userId, string userName, string userRole, string action, string entityType, string? entityId = null, string? oldValues = null, string? newValues = null, string? ipAddress = null);
}