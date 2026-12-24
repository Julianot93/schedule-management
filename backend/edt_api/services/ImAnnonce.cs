using edt_api.dtos;
using edt_api.models;
using Microsoft.EntityFrameworkCore;

namespace edt_api.services;

public class ImAnnonce : IAnnonce
{
    private readonly edt_api.config.AppDbContext _db;
    private readonly INotification _notification;

    public ImAnnonce(edt_api.config.AppDbContext db, INotification notification)
    {
        _db = db;
        _notification = notification;
    }

    private static List<string> SplitCsv(string? csv)
    {
        if (string.IsNullOrWhiteSpace(csv)) return new List<string>();
        return csv.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).ToList();
    }

    private static AnnonceDto ToDto(Annonce a, bool estLu)
    {
        var mentions = SplitCsv(a.mentionIds);
        var niveaux = SplitCsv(a.niveauIds);
        return new AnnonceDto
        {
            idAnnonce = a.idAnnonce,
            idPublication = a.idAnnonce,
            titre = a.titre,
            title = a.titre,
            resume = a.resume,
            summary = a.resume,
            contenu = a.contenu,
            content = a.contenu,
            description = !string.IsNullOrWhiteSpace(a.resume) ? a.resume : a.contenu,
            categorie = a.categorie,
            category = a.categorie,
            type = a.categorie,
            priorite = a.priorite,
            priority = a.priorite,
            estPrioritaire = !string.Equals(a.priorite, "normal", StringComparison.OrdinalIgnoreCase),
            epinglee = a.epinglee,
            pinned = a.epinglee,
            mentionIds = a.mentionIds,
            mentions = mentions,
            niveauIds = a.niveauIds,
            niveaux = niveaux,
            dateExpiration = a.dateExpiration,
            expiresAt = a.dateExpiration,
            pdfPath = a.pdfPath,
            edtIds = a.edtIds,
            status = a.status,
            auteur = a.auteur,
            datePublication = a.datePublication,
            published_at = a.datePublication,
            vues = a.vues,
            viewsCount = a.vues,
            lectures = a.vues,
            estLu = estLu,
            created_at = a.created_at,
            createdAt = a.created_at,
            updated_at = a.updated_at
        };
    }

    private async Task<HashSet<string>> GetReadIdsAsync(string? userId, IEnumerable<string> annonceIds)
    {
        if (string.IsNullOrEmpty(userId)) return new HashSet<string>();
        var ids = annonceIds.ToList();
        var read = await _db.AnnounceLectures.AsNoTracking()
            .Where(l => l.UtilisateurId == userId && ids.Contains(l.IdAnnonce))
            .Select(l => l.IdAnnonce)
            .ToListAsync();
        return new HashSet<string>(read);
    }

    public async Task<IEnumerable<AnnonceDto>> GetAllAsync(string? userId)
    {
        var res = await _db.Annonces.AsNoTracking()
            .OrderByDescending(a => a.epinglee)
            .ThenByDescending(a => a.created_at)
            .ToListAsync();
        var readIds = await GetReadIdsAsync(userId, res.Select(a => a.idAnnonce));
        return res.Select(a => ToDto(a, readIds.Contains(a.idAnnonce))).ToList();
    }

    public async Task<AnnoncePublishedResultDto> GetPublishedAsync(string? userId, string? search, string? type, int page, int limit)
        => await GetPublishedInternalAsync(userId, null, null, search, type, page, limit);

    public async Task<AnnoncePublishedResultDto> GetPublishedForPortalAsync(string mentionNom, string niveauNom, string portalUserKey, string? search, string? type, int page, int limit)
        => await GetPublishedInternalAsync(portalUserKey, mentionNom, niveauNom, search, type, page, limit);

    private async Task<AnnoncePublishedResultDto> GetPublishedInternalAsync(string? userId, string? mentionNom, string? niveauNom, string? search, string? type, int page, int limit)
    {
        if (page < 1) page = 1;
        if (limit < 1) limit = 10;
        if (limit > 100) limit = 100;

        var now = DateTime.UtcNow;
        var query = _db.Annonces.AsNoTracking()
            .Where(a => a.status == "Publié" && (a.dateExpiration == null || a.dateExpiration > now));

        if (mentionNom != null && niveauNom != null)
        {
            query = query.Where(a =>
                (a.mentionIds == "" || a.mentionIds.Contains(mentionNom)) &&
                (a.niveauIds == "" || a.niveauIds.Contains(niveauNom)));
        }

        if (!string.IsNullOrWhiteSpace(type) && !string.Equals(type, "all", StringComparison.OrdinalIgnoreCase))
        {
            query = query.Where(a => a.categorie == type);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var q = search.Trim();
            query = query.Where(a => a.titre.Contains(q) || a.resume.Contains(q) || a.contenu.Contains(q));
        }

        var totalCount = await query.CountAsync();
        var res = await query
            .OrderByDescending(a => a.epinglee)
            .ThenByDescending(a => a.datePublication)
            .Skip((page - 1) * limit)
            .Take(limit)
            .ToListAsync();

        var readIds = await GetReadIdsAsync(userId, res.Select(a => a.idAnnonce));

        return new AnnoncePublishedResultDto
        {
            Data = res.Select(a => ToDto(a, readIds.Contains(a.idAnnonce))).ToList(),
            Page = page,
            Limit = limit,
            TotalCount = totalCount,
            TotalPages = limit <= 0 ? 0 : (int)Math.Ceiling(totalCount / (double)limit)
        };
    }

    public async Task<AnnonceDto?> GetByIdAsync(string id, string? userId)
    {
        var res = await _db.Annonces.AsNoTracking().FirstOrDefaultAsync(a => a.idAnnonce == id);
        if (res == null) return null;
        var readIds = await GetReadIdsAsync(userId, new[] { id });
        return ToDto(res, readIds.Contains(id));
    }

    public async Task<AnnonceDto> CreateAsync(CreateAnnonceDto dto, string? creatorUserId)
    {
        var auteur = "Administration";
        if (!string.IsNullOrEmpty(creatorUserId))
        {
            var creator = await _db.Utilisateurs.AsNoTracking().FirstOrDefaultAsync(u => u.idUt == creatorUserId);
            if (creator != null)
            {
                var full = $"{creator.prenom} {creator.nom}".Trim();
                if (!string.IsNullOrEmpty(full)) auteur = full;
            }
        }

        var annonce = new Annonce
        {
            titre = (dto.titre ?? dto.title ?? string.Empty).Trim(),
            resume = (dto.resume ?? dto.summary ?? string.Empty).Trim(),
            contenu = dto.contenu ?? dto.content ?? string.Empty,
            categorie = string.IsNullOrWhiteSpace(dto.categorie ?? dto.category) ? "Scolarité" : (dto.categorie ?? dto.category)!.Trim(),
            priorite = string.IsNullOrWhiteSpace(dto.priorite ?? dto.priority) ? "normal" : (dto.priorite ?? dto.priority)!.Trim(),
            epinglee = dto.epinglee ?? dto.pinned ?? false,
            mentionIds = dto.mentionIds ?? (dto.mentions != null ? string.Join(", ", dto.mentions) : string.Empty),
            niveauIds = dto.niveauIds ?? (dto.niveaux != null ? string.Join(", ", dto.niveaux) : string.Empty),
            dateExpiration = dto.dateExpiration ?? dto.expiresAt,
            pdfPath = dto.pdfPath,
            edtIds = dto.edtIds ?? string.Empty,
            status = "Brouillon",
            auteur = auteur,
            created_at = DateTime.UtcNow
        };

        await _db.Annonces.AddAsync(annonce);
        await _db.SaveChangesAsync();
        return ToDto(annonce, false);
    }

    public async Task<bool> UpdateAsync(string id, UpdateAnnonceDto dto)
    {
        var res = await _db.Annonces.FirstOrDefaultAsync(a => a.idAnnonce == id);
        if (res == null) return false;

        var titre = dto.titre ?? dto.title;
        if (titre != null) res.titre = titre.Trim();
        var resume = dto.resume ?? dto.summary;
        if (resume != null) res.resume = resume.Trim();
        var contenu = dto.contenu ?? dto.content;
        if (contenu != null) res.contenu = contenu;
        var categorie = dto.categorie ?? dto.category;
        if (categorie != null) res.categorie = categorie.Trim();
        var priorite = dto.priorite ?? dto.priority;
        if (priorite != null) res.priorite = priorite.Trim();
        var epinglee = dto.epinglee ?? dto.pinned;
        if (epinglee.HasValue) res.epinglee = epinglee.Value;
        if (dto.mentionIds != null) res.mentionIds = dto.mentionIds;
        else if (dto.mentions != null) res.mentionIds = string.Join(", ", dto.mentions);
        if (dto.niveauIds != null) res.niveauIds = dto.niveauIds;
        else if (dto.niveaux != null) res.niveauIds = string.Join(", ", dto.niveaux);
        var expiration = dto.dateExpiration ?? dto.expiresAt;
        if (expiration.HasValue) res.dateExpiration = expiration.Value;
        if (dto.pdfPath != null) res.pdfPath = dto.pdfPath;
        if (dto.edtIds != null) res.edtIds = dto.edtIds;

        res.updated_at = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> PublishAsync(string id)
    {
        var res = await _db.Annonces.FirstOrDefaultAsync(a => a.idAnnonce == id);
        if (res == null) return false;
        if (res.status == "Publié") return true;

        res.status = "Publié";
        res.datePublication = DateTime.UtcNow;
        res.updated_at = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        await _notification.CreateAsync(new CreateNotificationDto
        {
            utilisateurId = null,
            titre = "Nouvelle annonce publiée",
            contenu = $"L'annonce « {res.titre} » est disponible sur le portail.",
            type = "Annonce",
            lien = $"/annonce/{res.idAnnonce}"
        });

        return true;
    }

    public async Task<bool> UnpublishAsync(string id)
    {
        var res = await _db.Annonces.FirstOrDefaultAsync(a => a.idAnnonce == id);
        if (res == null) return false;
        res.status = "Dépublié";
        res.updated_at = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> ArchiveAsync(string id)
    {
        var res = await _db.Annonces.FirstOrDefaultAsync(a => a.idAnnonce == id);
        if (res == null) return false;
        res.status = "Archivé";
        res.updated_at = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<int?> MarkViewedAsync(string id, string userId)
    {
        var res = await _db.Annonces.FirstOrDefaultAsync(a => a.idAnnonce == id);
        if (res == null) return null;

        var already = await _db.AnnounceLectures.AsNoTracking()
            .AnyAsync(l => l.IdAnnonce == id && l.UtilisateurId == userId);
        if (already) return res.vues;

        _db.AnnounceLectures.Add(new AnnonceLecture
        {
            IdAnnonce = id,
            UtilisateurId = userId,
            DateLecture = DateTime.UtcNow
        });
        res.vues += 1;
        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // Lecture concurrente déjà enregistrée (index unique) : recompter distinctement.
            var count = await _db.AnnounceLectures.AsNoTracking().CountAsync(l => l.IdAnnonce == id);
            return count;
        }
        return res.vues;
    }

    public async Task<bool> DeleteAsync(string id)
    {
        var res = await _db.Annonces.FirstOrDefaultAsync(a => a.idAnnonce == id);
        if (res == null) return false;
        res.IsDeleted = true;
        res.DeletedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }
}
