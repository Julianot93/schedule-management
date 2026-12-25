using System.Runtime.InteropServices;
using AutoMapper;
using edt_api.config;
using edt_api.dtos;
using edt_api.models;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace edt_api.services;

public class ImEdt : IEdt
{

    private readonly AppDbContext _db;
    private readonly IMapper _mapper;
    private readonly INotification _notification;
    private readonly IPushSubscription _pushSubscription;
    private readonly IPushNotificationService _pushService;

    public ImEdt(AppDbContext db, IMapper mapper, INotification notification, IPushSubscription pushSubscription, IPushNotificationService pushService)
    {
        _db = db;
        _mapper = mapper;
        _notification = notification;
        _pushSubscription = pushSubscription;
        _pushService = pushService;
    }
    
    public async Task<IEnumerable<EdtDto>> GetAllAsync(
        string id,
        DateOnly? startDate = null,
        DateOnly? endDate = null)
    {
        IQueryable<Edt> query = _db.Edts
            .AsNoTracking()
            .Include(e => e.enseignant)
            .ThenInclude(ee => ee.activites)
            .Include(a => a.matiere)
            .Include(m => m.mention)
            .Include(n => n.niveau)
            .Include(s => s.salle)
            .Include(a => a.anneeScolaire);

        if (id != "all")
        {
            if (startDate.HasValue && endDate.HasValue)
            {
                query = query.Where(e => e.enseignantId == id && e.jour >= startDate.Value && e.jour <= endDate.Value && e.anneeScolaire.status == "Active");
            }
            else
            {
                query = query.Where(e => e.enseignantId == id && e.anneeScolaire.status == "Active");
            }
        }
        else
        {
            if (startDate.HasValue && endDate.HasValue)
            {
                query = query.Where(e => e.jour >= startDate.Value && e.jour <= endDate.Value && e.anneeScolaire.status == "Active");
            }
            else
            {
                query = query.Where(e => e.anneeScolaire.status == "Active");
            }
        }
        var result = await query.ToListAsync();
        return _mapper.Map<IEnumerable<EdtDto>>(result);
    }

    public async Task<IEnumerable<EdtDto>> GetEdtByWeek(string id, string week)
    {
        IQueryable<Edt> query = _db.Edts
            .AsNoTracking()
            .Include(e => e.enseignant)
            .ThenInclude(ee => ee.activites)
            .Include(a => a.matiere)
            .Include(m => m.mention)
            .Include(n => n.niveau)
            .Include(s => s.salle)
            .Include(a => a.anneeScolaire)
            .Where(e => e.anneeScolaire.status == "Active" && e.enseignantId == id && e.semaine == week)
            .OrderBy(o => o.jour)
            .ThenBy(o => o.hDeb)
            .ThenBy(o => o.hFin);

        var result = await query.ToListAsync();
        return _mapper.Map<IEnumerable<EdtDto>>(result);
    }

    public async Task<IEnumerable<EdtDto>> GetTeacherScheduleAsync(string enseignantId, string? week = null)
    {
        IQueryable<Edt> query = _db.Edts
            .AsNoTracking()
            .Include(e => e.enseignant)
            .Include(a => a.matiere)
            .Include(m => m.mention)
            .Include(n => n.niveau)
            .Include(s => s.salle)
            .Include(a => a.anneeScolaire)
            .Where(e => e.anneeScolaire.status == "Active" && e.enseignantId == enseignantId)
            .OrderBy(o => o.jour)
            .ThenBy(o => o.hDeb)
            .ThenBy(o => o.hFin);

        if (!string.IsNullOrEmpty(week))
        {
            query = query.Where(e => e.semaine == week);
        }

        var result = await query.ToListAsync();

        // Espace enseignant : seuls les cours inclus dans une publication
        // au statut « Publié » sont visibles.
        var publishedEdtIds = await _db.Publications
            .AsNoTracking()
            .Where(p => p.status == "Publié")
            .Select(p => p.edtIds)
            .ToListAsync();
        var publishedSet = new HashSet<string>(publishedEdtIds.SelectMany(ids =>
            (ids ?? string.Empty).Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)));
        var published = result.Where(e => publishedSet.Contains(e.numEd)).ToList();

        return _mapper.Map<IEnumerable<EdtDto>>(published);
    }

    public async Task<EdtDto?> GetByIdAsync(string id)
    {
        var res = await _db.Edts.FindAsync(id);
       return res ==  null ? null : _mapper.Map<EdtDto>(res);
    }
    
    public async Task<bool> CheckConflitAsync(CreateEdtDto dto)
    {
        bool verifierEnseignant = string.Equals(
            dto.type,
            "Hebdomadaire",
            StringComparison.OrdinalIgnoreCase
        );

        var conflit = await _db.Edts
            .Where(e => e.jour == dto.jour)
            .Where(e => e.hDeb < dto.hFin && e.hFin > dto.hDeb)
            .Where(e =>
                e.salleId == dto.idSalle ||
                (e.mentionId == dto.mentionId &&
                e.niveauId == dto.niveauId) ||
                (verifierEnseignant &&
                e.enseignantId == dto.enseignantId)
            )
            .AnyAsync();

        return conflit;
    }

    public async Task<string?> GetConflictMessageAsync(CreateEdtDto dto)
    {
        bool verifierEnseignant = string.Equals(
            dto.type,
            "Hebdomadaire",
            StringComparison.OrdinalIgnoreCase
        );

        var coursDuMemeCreneau = _db.Edts
            .Where(e => e.jour == dto.jour)
            .Where(e => e.hDeb < dto.hFin && e.hFin > dto.hDeb);

        // 1. Vérifier la disponibilité de l'enseignant uniquement
        // pour les emplois du temps hebdomadaires.
        if (verifierEnseignant)
        {
            bool enseignantOccupe = await coursDuMemeCreneau
                .AnyAsync(e => e.enseignantId == dto.enseignantId);

            if (enseignantOccupe)
            {
                return "L'enseignant est déjà occupé par un autre cours sur ce créneau.";
            }
        }

        // 2. Vérifier la disponibilité de la salle pour tous les types.
        var conflitSalle = await coursDuMemeCreneau
            .Include(e => e.salle)
            .FirstOrDefaultAsync(e => e.salleId == dto.idSalle);

        if (conflitSalle != null)
        {
            return $"La salle {conflitSalle.salle?.nomSalle} est déjà réservée.";
        }

        // 3. Vérifier le chevauchement pour le même niveau et la même mention.
        bool conflitNiveau = await coursDuMemeCreneau
            .AnyAsync(e =>
                e.mentionId == dto.mentionId &&
                e.niveauId == dto.niveauId
            );

        if (conflitNiveau)
        {
            return $"Le niveau {dto.niveauId} ({dto.mentionId}) a déjà un autre cours prévu à cette heure.";
        }

        return null;
    }

    public async Task<EdtDto> AddAsync(CreateEdtDto dto)
    {
        var now = DateTime.Now;
        
        var conflictMessage = await GetConflictMessageAsync(dto);
        if (conflictMessage != null)
        {
            throw new EdtConflictException(conflictMessage);
        }

        var activeAnne = await _db.AnneeScolaires.Where(a => a.status == "Active").FirstOrDefaultAsync();
        if (activeAnne == null) 
            throw new(message: "Annee introuvable");
        
        var edt = new Edt
        {
            anneeId = activeAnne.idAnnee,
            hDeb = dto.hDeb,
            hFin = dto.hFin,
            jour = dto.jour,
            type = dto.type,
            disponibilite = dto.dispo,
            created_at = now,
            mentionId = dto.mentionId,
            niveauId = dto.niveauId,
            matiereId = dto.matiereId,
            enseignantId = dto.enseignantId,
            responsableId = dto.responsableId,
            salleId = dto.idSalle,
            semaine = $"{dto.semaine}"
        };
        await _db.Edts.AddAsync(edt);
        await _db.SaveChangesAsync();

        var notificationUsers = new List<string>();
        if (!string.IsNullOrEmpty(edt.enseignantId)) notificationUsers.Add(edt.enseignantId);
        if (!string.IsNullOrEmpty(edt.responsableId) && !notificationUsers.Contains(edt.responsableId)) notificationUsers.Add(edt.responsableId);

        foreach (var userId in notificationUsers)
        {
            var created = await _notification.CreateAsync(new CreateNotificationDto
            {
                utilisateurId = userId,
                titre = "Emploi du temps publié",
                contenu = $"Un nouveau cours a été programmé le {edt.jour:dd/MM/yyyy} de {edt.hDeb:HH:mm} à {edt.hFin:HH:mm}.",
                type = "EmploiDuTemps",
                lien = $"/planning?edt={edt.numEd}"
            });

            var subs = await _pushSubscription.GetByUserAsync(userId);
            var subList = subs.Select(s => new PushSubscription
            {
                endpoint = s.endpoint,
                p256dh = s.p256dh,
                auth = s.auth,
                utilisateurId = s.utilisateurId
            }).ToList();
            await _pushService.SendToUserAsync(userId, created.titre, created.contenu, created.lien, subList);
        }

        // Cibler les étudiants par mention/niveau de l'EDT
        var edtMentionIds = new List<int?>() { edt.mentionId }.Where(i => i.HasValue).Select(i => i.GetValueOrDefault()).ToList();
        var edtNiveauIds = new List<int?>() { edt.niveauId }.Where(i => i.HasValue).Select(i => i.GetValueOrDefault()).ToList();

        if (edtMentionIds.Any() || edtNiveauIds.Any())
        {
            var createdEtudiant = await _notification.CreateAsync(new CreateNotificationDto
            {
                utilisateurId = null,
                titre = "Emploi du temps publié",
                contenu = $"Un nouveau cours a été programmé le {edt.jour:dd/MM/yyyy} de {edt.hDeb:HH:mm} à {edt.hFin:HH:mm}.",
                type = "EmploiDuTemps",
                lien = $"/planning?edt={edt.numEd}"
            });

            var targetSubs = await _pushSubscription.GetForTargetsAsync(edtMentionIds, edtNiveauIds);
            var subListEtudiant = targetSubs.Select(s => new PushSubscription
            {
                endpoint = s.endpoint,
                p256dh = s.p256dh,
                auth = s.auth
            }).ToList();

            if (subListEtudiant.Count > 0)
            {
                await _pushService.SendToUserAsync(null, createdEtudiant.titre, createdEtudiant.contenu, createdEtudiant.lien, subListEtudiant);
            }
        }

        TimeOnly deb = TimeOnly.Parse(dto.hDeb.ToString());
        TimeOnly fin = TimeOnly.Parse(dto.hFin.ToString());
        TimeSpan diff = fin.ToTimeSpan() -  deb.ToTimeSpan();
        
        var activite = await _db.Activites
            .FirstOrDefaultAsync(a =>
                a.enseignantId == dto.enseignantId &&
                a.matiereId == dto.matiereId &&
                a.statusActivite == ""
            );
        
        if (activite != null)
        {
            activite.heureEffectue = Double.Parse(diff.TotalHours.ToString());
            activite.statusActivite = "En attente";
            activite.updated_at =  now;
            activite.created_at = now;
            await _db.SaveChangesAsync();
        }
        else
        {
            var activites = new Activite
            {
                enseignantId = dto.enseignantId,
                matiereId = dto.matiereId,
                heureEffectue = Double.Parse(diff.TotalHours.ToString()),
                statusActivite = "En attente",
                created_at = now,
            };
            await _db.Activites.AddAsync(activites);
            await _db.SaveChangesAsync();
        }
        
        return _mapper.Map<EdtDto>(edt);
    }

    public async Task<bool> UpdateStatusAsync(string id)
    {
        var res = await _db.Edts
            .Include(e => e.enseignant)
            .FirstOrDefaultAsync(e => e.numEd == id);

        if (res == null)
            return false;

        var acts = await _db.Activites.FirstOrDefaultAsync(a =>
            a.enseignantId == res.enseignantId &&
            a.created_at == res.created_at);
        
        res.disponibilite = "Terminé";
        
        if (acts != null)
        {
            acts.statusActivite = "Accompli";
            acts.updated_at = DateTime.Now;
        }

        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> CancelAsync(string id)
    {
        var res = await _db.Edts
            .Include(e => e.enseignant)
            .FirstOrDefaultAsync(e => e.numEd == id);

        if (res == null)
            return false;

        // var dispo = await  _db.Disponibilites.Include(e => e.enseignant)
        //     .Where(a => a.enseignantId == res.enseignantId && res.hDeb >= a.hDeb && res.hFin <= a.hFin && res.jour == a.dateDispo)
        //     .ToListAsync();
        // if (dispo.Count == 0) return false;
        
        var acts = await _db.Activites.FirstOrDefaultAsync(a =>
            a.enseignantId == res.enseignantId &&
            a.created_at == res.created_at);
        
        res.disponibilite = "Annulé";
        
        if (acts != null)
        {
            acts.statusActivite = "Inaccompli";
            acts.updated_at = DateTime.Now;
        }
        await _db.SaveChangesAsync();
        return true;
    }


    public async Task<bool> UpdateAsync(string id, UpdateEdtDto dto)
    {
        var res = await _db.Edts.FindAsync(id);
        if (res == null) return false;
        
        _mapper.Map(dto, res);
        await _db.SaveChangesAsync();

        var notificationUsers = new List<string>();
        if (!string.IsNullOrEmpty(res.enseignantId)) notificationUsers.Add(res.enseignantId);
        if (!string.IsNullOrEmpty(res.responsableId) && !notificationUsers.Contains(res.responsableId)) notificationUsers.Add(res.responsableId);

        foreach (var userId in notificationUsers)
        {
            var created = await _notification.CreateAsync(new CreateNotificationDto
            {
                utilisateurId = userId,
                titre = "Emploi du temps modifié",
                contenu = $"Un cours a été modifié pour le {res.jour:dd/MM/yyyy} de {res.hDeb:HH:mm} à {res.hFin:HH:mm}.",
                type = "EmploiDuTemps",
                lien = $"/planning?edt={res.numEd}"
            });

            var subs = await _pushSubscription.GetByUserAsync(userId);
            var subList = subs.Select(s => new PushSubscription
            {
                endpoint = s.endpoint,
                p256dh = s.p256dh,
                auth = s.auth,
                utilisateurId = s.utilisateurId
            }).ToList();
            await _pushService.SendToUserAsync(userId, created.titre, created.contenu, created.lien, subList);
        }

        // Cibler les étudiants par mention/niveau de l'EDT
        var edtMentionIdsUpd = new List<int?>() { res.mentionId }.Where(i => i.HasValue).Select(i => i.GetValueOrDefault()).ToList();
        var edtNiveauIdsUpd = new List<int?>() { res.niveauId }.Where(i => i.HasValue).Select(i => i.GetValueOrDefault()).ToList();

        if (edtMentionIdsUpd.Any() || edtNiveauIdsUpd.Any())
        {
            var createdEtudiant = await _notification.CreateAsync(new CreateNotificationDto
            {
                utilisateurId = null,
                titre = "Emploi du temps modifié",
                contenu = $"Un cours a été modifié pour le {res.jour:dd/MM/yyyy} de {res.hDeb:HH:mm} à {res.hFin:HH:mm}.",
                type = "EmploiDuTemps",
                lien = $"/planning?edt={res.numEd}"
            });

            var targetSubs = await _pushSubscription.GetForTargetsAsync(edtMentionIdsUpd, edtNiveauIdsUpd);
            var subListEtudiant = targetSubs.Select(s => new PushSubscription
            {
                endpoint = s.endpoint,
                p256dh = s.p256dh,
                auth = s.auth
            }).ToList();

            if (subListEtudiant.Count > 0)
            {
                await _pushService.SendToUserAsync(null, createdEtudiant.titre, createdEtudiant.contenu, createdEtudiant.lien, subListEtudiant);
            }
        }

        return true;
    }

    public async Task<bool> DeleteAsync(string id)
    {
        var res =  await _db.Edts.FindAsync(id);
        if (res == null) return false;
        res.IsDeleted = true;
        res.DeletedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> RestoreAsync(string id)
    {
        var res = await _db.Edts.IgnoreQueryFilters().FirstOrDefaultAsync(e => e.numEd == id);
        if (res == null) return false;
        res.IsDeleted = false;
        res.DeletedAt = null;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> PermanentDeleteAsync(string id)
    {
        var res = await _db.Edts.IgnoreQueryFilters().FirstOrDefaultAsync(e => e.numEd == id);
        if (res == null) return false;
        _db.Edts.Remove(res);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<IEnumerable<EdtDto>> GetDeletedAsync()
    {
        var res = await _db.Edts.IgnoreQueryFilters()
            .Where(e => e.IsDeleted)
            .ToListAsync();
        return _mapper.Map<IEnumerable<EdtDto>>(res);
    }

}