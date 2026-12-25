using edt_api.config;
using edt_api.dtos;
using edt_api.models;
using Microsoft.EntityFrameworkCore;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace edt_api.services;

public class ImPushSubscription : IPushSubscription
{
    private readonly AppDbContext _db;

    public ImPushSubscription(AppDbContext db)
    {
        _db = db;
    }

    public async Task<PushSubscriptionDto?> SubscribeAsync(string? utilisateurId, string? codeAcces, int? mentionId, int? niveauId, SubscribePushDto dto)
    {
        var existing = await _db.PushSubscriptions
            .FirstOrDefaultAsync(p => p.endpoint == dto.endpoint
                && p.utilisateurId == utilisateurId
                && p.codeAcces == codeAcces
                && p.mentionId == mentionId
                && p.niveauId == niveauId);

        if (existing != null)
        {
            existing.p256dh = dto.p256dh;
            existing.auth = dto.auth;
            existing.userAgent = dto.userAgent;
            existing.codeAcces = codeAcces;
            existing.mentionId = mentionId;
            existing.niveauId = niveauId;
            await _db.SaveChangesAsync();
            return ToDto(existing);
        }

        var subscription = new PushSubscription
        {
            utilisateurId = utilisateurId,
            codeAcces = codeAcces,
            mentionId = mentionId,
            niveauId = niveauId,
            endpoint = dto.endpoint,
            p256dh = dto.p256dh,
            auth = dto.auth,
            userAgent = dto.userAgent,
            dateCreation = DateTime.UtcNow
        };

        _db.PushSubscriptions.Add(subscription);
        await _db.SaveChangesAsync();

        return ToDto(subscription);
    }

    public async Task<bool> UnsubscribeAsync(string endpoint, string? utilisateurId = null, string? codeAcces = null, int? mentionId = null, int? niveauId = null)
    {
        var sub = await _db.PushSubscriptions
            .FirstOrDefaultAsync(p => p.endpoint == endpoint
                && p.utilisateurId == utilisateurId
                && p.codeAcces == codeAcces
                && p.mentionId == mentionId
                && p.niveauId == niveauId);
        if (sub == null) return false;
        _db.PushSubscriptions.Remove(sub);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<IEnumerable<PushSubscriptionDto>> GetByUserAsync(string utilisateurId)
    {
        var subs = await _db.PushSubscriptions
            .AsNoTracking()
            .Where(p => p.utilisateurId == utilisateurId)
            .OrderByDescending(p => p.dateCreation)
            .ToListAsync();

        return subs.Select(ToDto);
    }

    public async Task<IEnumerable<PushSubscriptionDto>> GetByCodeAccesAsync(string codeAcces)
    {
        var subs = await _db.PushSubscriptions
            .AsNoTracking()
            .Where(p => p.codeAcces == codeAcces)
            .OrderByDescending(p => p.dateCreation)
            .ToListAsync();

        return subs.Select(ToDto);
    }

    public async Task<IEnumerable<PushSubscriptionDto>> GetForTargetsAsync(IEnumerable<int>? mentionIds = null, IEnumerable<int>? niveauIds = null, bool includeUserSubs = false)
    {
        IQueryable<PushSubscription> query = _db.PushSubscriptions.AsNoTracking();

        var hasMention = mentionIds != null && mentionIds.Any();
        var hasNiveau = niveauIds != null && niveauIds.Any();
        var mentionList = mentionIds ?? Enumerable.Empty<int>();
        var niveauList = niveauIds ?? Enumerable.Empty<int>();

        if (hasMention || hasNiveau)
        {
            query = query.Where(p => p.mentionId != null || p.niveauId != null);

            if (hasMention && hasNiveau)
            {
                query = query.Where(p =>
                    (p.mentionId != null && mentionList.Contains(p.mentionId.Value)) ||
                    (p.niveauId != null && niveauList.Contains(p.niveauId.Value)));
            }
            else if (hasMention)
            {
                query = query.Where(p => p.mentionId != null && mentionList.Contains(p.mentionId.Value));
            }
            else
            {
                query = query.Where(p => p.niveauId != null && niveauList.Contains(p.niveauId.Value));
            }
        }

        if (includeUserSubs)
        {
            query = query.Where(p => p.utilisateurId != null || p.mentionId != null || p.niveauId != null);
        }
        else
        {
            query = query.Where(p => p.mentionId != null || p.niveauId != null);
        }

        var subs = await query.OrderByDescending(p => p.dateCreation).ToListAsync();
        return subs.Select(ToDto);
    }

    public async Task<IEnumerable<PushSubscriptionDto>> GetAllAsync()
    {
        var subs = await _db.PushSubscriptions
            .AsNoTracking()
            .OrderByDescending(p => p.dateCreation)
            .ToListAsync();

        return subs.Select(ToDto);
    }

    public async Task<bool> RemoveExpiredAsync(string endpoint)
    {
        var sub = await _db.PushSubscriptions.FirstOrDefaultAsync(p => p.endpoint == endpoint);
        if (sub == null) return false;
        _db.PushSubscriptions.Remove(sub);
        await _db.SaveChangesAsync();
        return true;
    }

    private static PushSubscriptionDto ToDto(PushSubscription s)
    {
        return new PushSubscriptionDto
        {
            id = s.id,
            utilisateurId = s.utilisateurId,
            codeAcces = s.codeAcces,
            mentionId = s.mentionId,
            niveauId = s.niveauId,
            endpoint = s.endpoint,
            p256dh = s.p256dh,
            auth = s.auth,
            userAgent = s.userAgent,
            dateCreation = s.dateCreation
        };
    }
}
