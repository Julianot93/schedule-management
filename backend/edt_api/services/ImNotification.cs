using AutoMapper;
using edt_api.config;
using edt_api.dtos;
using edt_api.models;
using Microsoft.EntityFrameworkCore;

namespace edt_api.services;

public class ImNotification : INotification
{
    private readonly AppDbContext _db;
    private readonly IMapper _mapper;

    public ImNotification(AppDbContext db, IMapper mapper)
    {
        _db = db;
        _mapper = mapper;
    }

    public async Task<IEnumerable<NotificationDto>> GetByUserAsync(string utilisateurId, string? filter = null)
    {
        IQueryable<Notification> query = _db.Notifications
            .AsNoTracking()
            .Where(n => (n.utilisateurId == utilisateurId || n.utilisateurId == null) && !n.IsDeleted)
            .OrderByDescending(n => n.dateCreation);

        if (!string.IsNullOrEmpty(filter))
        {
            switch (filter.ToLowerInvariant())
            {
                case "lues":
                    query = query.Where(n => n.estLu);
                    break;
                case "nonlues":
                case "non_lues":
                case "unread":
                    query = query.Where(n => !n.estLu);
                    break;
            }
        }

        var result = await query.ToListAsync();
        return _mapper.Map<IEnumerable<NotificationDto>>(result);
    }

    public async Task<int> GetUnreadCountAsync(string utilisateurId)
    {
        return await _db.Notifications
            .AsNoTracking()
            .CountAsync(n => (n.utilisateurId == utilisateurId || n.utilisateurId == null)
                && !n.estLu && !n.IsDeleted);
    }

    public async Task<NotificationDto?> GetByIdAsync(string id, string utilisateurId)
    {
        var n = await _db.Notifications
            .AsNoTracking()
            .FirstOrDefaultAsync(n => n.idNotification == id && !n.IsDeleted
                && (n.utilisateurId == utilisateurId || n.utilisateurId == null));

        return n == null ? null : _mapper.Map<NotificationDto>(n);
    }

    public async Task<bool> MarkAsReadAsync(string id, string utilisateurId)
    {
        var n = await _db.Notifications.FirstOrDefaultAsync(n => n.idNotification == id && !n.IsDeleted
            && (n.utilisateurId == utilisateurId || n.utilisateurId == null));
        if (n == null) return false;
        n.estLu = true;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> MarkAllAsReadAsync(string utilisateurId)
    {
        var notifications = await _db.Notifications
            .Where(n => (n.utilisateurId == utilisateurId || n.utilisateurId == null)
                && !n.estLu && !n.IsDeleted)
            .ToListAsync();

        foreach (var n in notifications)
        {
            n.estLu = true;
        }

        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteAsync(string id, string utilisateurId)
    {
        var n = await _db.Notifications.FirstOrDefaultAsync(n => n.idNotification == id && !n.IsDeleted
            && n.utilisateurId == utilisateurId);
        if (n == null) return false;
        n.IsDeleted = true;
        n.DeletedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<NotificationDto> CreateAsync(CreateNotificationDto dto)
    {
        var notification = new Notification
        {
            utilisateurId = dto.utilisateurId,
            titre = dto.titre,
            contenu = dto.contenu,
            type = dto.type,
            lien = dto.lien,
            estLu = false,
            dateCreation = DateTime.UtcNow
        };

        _db.Notifications.Add(notification);
        await _db.SaveChangesAsync();
        return _mapper.Map<NotificationDto>(notification);
    }

    public async Task<IEnumerable<NotificationDto>> GetAllAsync()
    {
        var result = await _db.Notifications
            .AsNoTracking()
            .Where(n => !n.IsDeleted)
            .OrderByDescending(n => n.dateCreation)
            .ToListAsync();
        return _mapper.Map<IEnumerable<NotificationDto>>(result);
    }
}
