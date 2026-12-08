using edt_api.dtos;
using edt_api.models;

namespace edt_api.services;

public interface INotification
{
    Task<IEnumerable<NotificationDto>> GetByUserAsync(string utilisateurId, string? filter = null);
    Task<int> GetUnreadCountAsync(string utilisateurId);
    Task<NotificationDto?> GetByIdAsync(string id, string utilisateurId);
    Task<bool> MarkAsReadAsync(string id, string utilisateurId);
    Task<bool> MarkAllAsReadAsync(string utilisateurId);
    Task<bool> DeleteAsync(string id, string utilisateurId);
    Task<NotificationDto> CreateAsync(CreateNotificationDto dto);
    Task<IEnumerable<NotificationDto>> GetAllAsync();
}
