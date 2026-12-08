using AutoMapper;
using edt_api.config;
using edt_api.dtos;
using edt_api.models;
using Microsoft.EntityFrameworkCore;

namespace edt_api.services;

public class ImPublication : IPublication
{
    private readonly AppDbContext _db;
    private readonly IMapper _mapper;
    private readonly INotification _notification;
    private readonly IPushSubscription _pushSubscription;
    private readonly IPushNotificationService _pushService;

    public ImPublication(AppDbContext db, IMapper mapper, INotification notification, IPushSubscription pushSubscription, IPushNotificationService pushService)
    {
        _db = db;
        _mapper = mapper;
        _notification = notification;
        _pushSubscription = pushSubscription;
        _pushService = pushService;
    }

    public async Task<IEnumerable<PublicationDto>> GetAllAsync()
    {
        var res = await _db.Publications.AsNoTracking().OrderByDescending(p => p.created_at).ToListAsync();
        return _mapper.Map<IEnumerable<PublicationDto>>(res);
    }

    public async Task<PublicationDto?> GetByIdAsync(string id)
    {
        var res = await _db.Publications.AsNoTracking().FirstOrDefaultAsync(p => p.idPublication == id);
        return res == null ? null : _mapper.Map<PublicationDto>(res);
    }

    public async Task<IEnumerable<PublicationDto>> GetPublishedAsync()
    {
        var res = await _db.Publications.AsNoTracking().Where(p => p.status == "Publié").OrderByDescending(p => p.published_at).ToListAsync();
        return _mapper.Map<IEnumerable<PublicationDto>>(res);
    }

    public async Task<PublicationDto> CreateAsync(CreatePublicationDto dto)
    {
        var pub = new Publication
        {
            dateDebut = dto.dateDebut,
            dateFin = dto.dateFin,
            semaine = dto.semaine,
            mentionIds = dto.mentionIds,
            niveauIds = dto.niveauIds,
            edtIds = dto.edtIds,
            pdfPath = dto.pdfPath,
            status = "Brouillon",
            created_at = DateTime.UtcNow
        };
        await _db.Publications.AddAsync(pub);
        await _db.SaveChangesAsync();
        return _mapper.Map<PublicationDto>(pub);
    }

    public async Task<bool> UpdateAsync(string id, UpdatePublicationDto dto)
    {
        var res = await _db.Publications.FirstOrDefaultAsync(p => p.idPublication == id);
        if (res == null) return false;
        if (dto.dateDebut.HasValue) res.dateDebut = dto.dateDebut.Value;
        if (dto.dateFin.HasValue) res.dateFin = dto.dateFin.Value;
        if (dto.semaine != null) res.semaine = dto.semaine;
        if (dto.mentionIds != null) res.mentionIds = dto.mentionIds;
        if (dto.niveauIds != null) res.niveauIds = dto.niveauIds;
        if (dto.edtIds != null) res.edtIds = dto.edtIds;
        if (dto.pdfPath != null) res.pdfPath = dto.pdfPath;
        res.updated_at = DateTime.UtcNow;
        // require re-validation after update
        if (res.status == "Publié") res.status = "Brouillon";
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> PublishAsync(string id)
    {
        var res = await _db.Publications.FirstOrDefaultAsync(p => p.idPublication == id);
        if (res == null) return false;
        res.status = "Publié";
        res.published_at = DateTime.UtcNow;
        res.updated_at = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        var created = await _notification.CreateAsync(new CreateNotificationDto
        {
            utilisateurId = null,
            titre = "Nouvelle annonce publiée",
            contenu = $"Une nouvelle annonce ({res.semaine}) est disponible sur le portail.",
            type = "Annonce",
            lien = $"/publication/{res.idPublication}"
        });

        var mentionIds = ParseIds(res.mentionIds);
        var niveauIds = ParseIds(res.niveauIds);

        var targetSubs = await _pushSubscription.GetForTargetsAsync(mentionIds, niveauIds);
        var subList = targetSubs.Select(s => new PushSubscription
        {
            endpoint = s.endpoint,
            p256dh = s.p256dh,
            auth = s.auth
        }).ToList();

        if (subList.Count > 0)
        {
            await _pushService.SendToUserAsync(null, created.titre, created.contenu, created.lien, subList);
        }

        return true;
    }

    private static IEnumerable<int> ParseIds(string? csv)
    {
        if (string.IsNullOrWhiteSpace(csv)) return Enumerable.Empty<int>();
        return csv.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Where(s => int.TryParse(s, out _))
            .Select(int.Parse);
    }

    public async Task<bool> UnpublishAsync(string id)
    {
        var res = await _db.Publications.FirstOrDefaultAsync(p => p.idPublication == id);
        if (res == null) return false;
        res.status = "Dépublié";
        res.updated_at = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> ArchiveAsync(string id)
    {
        var res = await _db.Publications.FirstOrDefaultAsync(p => p.idPublication == id);
        if (res == null) return false;
        res.status = "Archivé";
        res.updated_at = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteAsync(string id)
    {
        var res = await _db.Publications.FirstOrDefaultAsync(p => p.idPublication == id);
        if (res == null) return false;
        res.IsDeleted = true;
        res.DeletedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }
}
