using edt_api.config;
using edt_api.dtos;
using edt_api.models;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace edt_api.services;

public class ImAccessCodeService : IAccessCodeService
{
    private readonly AppDbContext _db;
    private readonly AccessSessionService _session;

    public ImAccessCodeService(AppDbContext db, AccessSessionService session)
    {
        _db = db;
        _session = session;
    }

    public async Task<(AccessCodeDetailDto detail, string codePlain)> GenererCodeAsync(AccessCodeCreateDto dto)
    {
        var mention = await _db.Mentions.AsNoTracking().FirstOrDefaultAsync(m => m.idMent == dto.mentionId && !m.IsDeleted);
        if (mention == null)
            throw new InvalidOperationException("Mention introuvable.");

        var niveau = await _db.Niveaux.AsNoTracking().FirstOrDefaultAsync(n => n.idNiv == dto.niveauId && !n.IsDeleted);
        if (niveau == null)
            throw new InvalidOperationException("Niveau introuvable.");

        var codeActifExiste = await _db.CodesAccesEtudiants
            .AnyAsync(c => c.mentionId == dto.mentionId && c.niveauId == dto.niveauId && c.estActive);
        if (codeActifExiste)
            throw new InvalidOperationException("Un code actif existe déjà pour cette promotion.");

        var codePlain = AccessSessionService.GenerateRandomCode();
        var (hash, salt) = _session.HashCode(codePlain);

        var code = new CodeAccesEtudiant
        {
            mentionId = dto.mentionId,
            niveauId = dto.niveauId,
            codeHash = hash,
            codeSalt = salt,
            estActive = true,
            dateCreation = DateTime.UtcNow,
            dateExpiration = dto.dateExpiration
        };

        _db.CodesAccesEtudiants.Add(code);
        await _db.SaveChangesAsync();

        var detail = MapToDetailDto(code);
        detail.mentionNom = mention.nomMent;
        detail.niveauIntitule = niveau.intitule;
        return (detail, codePlain);
    }

    public async Task<IEnumerable<AccessCodeListDto>> ListerCodesAsync()
    {
        var codes = await _db.CodesAccesEtudiants
            .Include(c => c.mention)
            .Include(c => c.niveau)
            .OrderByDescending(c => c.dateCreation)
            .Select(c => new AccessCodeListDto
            {
                id = c.id,
                mentionId = c.mentionId,
                mentionNom = c.mention != null ? c.mention.nomMent : null,
                niveauId = c.niveauId,
                niveauIntitule = c.niveau != null ? c.niveau.intitule : null,
                estActive = c.estActive,
                dateExpiration = c.dateExpiration,
                dateCreation = c.dateCreation,
                dateDesactivation = c.dateDesactivation,
                dateRenouvellement = c.dateRenouvellement
            })
            .ToListAsync();

        return codes;
    }

    public async Task<AccessCodeDetailDto?> ObtenirCodeAsync(string id)
    {
        var code = await _db.CodesAccesEtudiants
            .Include(c => c.mention)
            .Include(c => c.niveau)
            .FirstOrDefaultAsync(c => c.id == id);

        if (code == null) return null;
        return MapToDetailDto(code);
    }

    public async Task<bool> DesactiverCodeAsync(string id)
    {
        var code = await _db.CodesAccesEtudiants.FirstOrDefaultAsync(c => c.id == id);
        if (code == null || !code.estActive) return false;

        code.estActive = false;
        code.dateDesactivation = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> SupprimerCodeAsync(string id)
    {
        var code = await _db.CodesAccesEtudiants.FirstOrDefaultAsync(c => c.id == id);
        if (code == null) return false;

        _db.CodesAccesEtudiants.Remove(code);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> ReactiverCodeAsync(string id)
    {
        var code = await _db.CodesAccesEtudiants.FirstOrDefaultAsync(c => c.id == id);
        if (code == null || code.estActive) return false;

        // Vérifier qu'aucun autre code actif n'existe pour cette promotion
        var autreActif = await _db.CodesAccesEtudiants
            .AnyAsync(c => c.mentionId == code.mentionId && c.niveauId == code.niveauId && c.estActive && c.id != id);
        if (autreActif)
            throw new InvalidOperationException("Un code actif existe déjà pour cette promotion.");

        code.estActive = true;
        code.dateDesactivation = null;
        code.dateBlocage = null;
        code.tentativesEchec = 0;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<(AccessCodeDetailDto detail, string codePlain)> RenouvelerCodeAsync(string id, AccessCodeRenewRequest dto)
    {
        var code = await _db.CodesAccesEtudiants
            .Include(c => c.mention)
            .Include(c => c.niveau)
            .FirstOrDefaultAsync(c => c.id == id);
        if (code == null) throw new InvalidOperationException("Code introuvable.");

        var nouveauCodePlain = AccessSessionService.GenerateRandomCode();
        var (nouveauHash, nouveauSalt) = _session.HashCode(nouveauCodePlain);

        code.codePrecedentHash = code.codeHash;
        code.codeHash = nouveauHash;
        code.codeSalt = nouveauSalt;
        code.dateRenouvellement = DateTime.UtcNow;
        code.dateExpiration = dto.dateExpiration;
        code.tentativesEchec = 0;
        code.dateBlocage = null;

        await _db.SaveChangesAsync();

        var detail = MapToDetailDto(code);
        return (detail, nouveauCodePlain);
    }

    public async Task<AccessCodeValidateResponse> ValiderCodeAsync(int mentionId, int niveauId, string accessCode)
    {
        var reponseEchec = new AccessCodeValidateResponse
        {
            estValide = false,
            message = "Mention, niveau ou code d'accès invalide.",
            mentionId = mentionId,
            niveauId = niveauId
        };

        if (string.IsNullOrWhiteSpace(accessCode))
            return reponseEchec;

        var mentionExiste = await _db.Mentions.AnyAsync(m => m.idMent == mentionId && !m.IsDeleted);
        if (!mentionExiste) return reponseEchec;

        var niveauExiste = await _db.Niveaux.AnyAsync(n => n.idNiv == niveauId && !n.IsDeleted);
        if (!niveauExiste) return reponseEchec;

        var code = await _db.CodesAccesEtudiants
            .Include(c => c.mention)
            .Include(c => c.niveau)
            .FirstOrDefaultAsync(c => c.mentionId == mentionId && c.niveauId == niveauId && c.estActive);

        if (code == null) return reponseEchec;

        // Vérifier blocage force brute
        if (code.dateBlocage.HasValue && code.dateBlocage.Value > DateTime.UtcNow)
            return reponseEchec;

        // Vérifier expiration
        if (code.dateExpiration.HasValue && code.dateExpiration.Value < DateTime.UtcNow)
            return reponseEchec;

        // Vérifier le hash du code
        if (!_session.VerifyCode(accessCode.Trim(), code.codeHash, code.codeSalt))
        {
            code.tentativesEchec++;
            if (code.tentativesEchec >= 5)
            {
                code.dateBlocage = DateTime.UtcNow.AddMinutes(15);
            }
            await _db.SaveChangesAsync();
            return reponseEchec;
        }

        // Succès : reset tentatives et générer token
        code.tentativesEchec = 0;
        code.dateBlocage = null;
        await _db.SaveChangesAsync();

        var token = _session.GenerateToken(mentionId, niveauId);

        return new AccessCodeValidateResponse
        {
            estValide = true,
            token = token,
            mentionId = mentionId,
            niveauId = niveauId,
            mentionNom = code.mention?.nomMent,
            niveauIntitule = code.niveau?.intitule,
            expiration = DateTime.UtcNow.AddMinutes(480),
            message = "Accès autorisé."
        };
    }

    public async Task<AccessSessionVerifyResponse> VerifierSessionAsync(string token)
    {
        var principal = _session.ValidateToken(token);
        if (principal == null)
        {
            return new AccessSessionVerifyResponse
            {
                estValide = false,
                message = "Session invalide ou expirée."
            };
        }

        var mentionId = _session.GetMentionId(principal);
        var niveauId = _session.GetNiveauId(principal);

        if (!mentionId.HasValue || !niveauId.HasValue)
        {
            return new AccessSessionVerifyResponse
            {
                estValide = false,
                message = "Session invalide."
            };
        }

        // Vérifier que le code associé est encore actif (pas désactivé entre-temps)
        var codeActif = await _db.CodesAccesEtudiants
            .AnyAsync(c => c.mentionId == mentionId.Value && c.niveauId == niveauId.Value && c.estActive);

        if (!codeActif)
        {
            return new AccessSessionVerifyResponse
            {
                estValide = false,
                message = "L'accès à cette promotion a été révoqué."
            };
        }

        var mention = await _db.Mentions.FindAsync(mentionId.Value);
        var niveau = await _db.Niveaux.FindAsync(niveauId.Value);

        return new AccessSessionVerifyResponse
        {
            estValide = true,
            mentionId = mentionId.Value,
            niveauId = niveauId.Value,
            mentionNom = mention?.nomMent,
            niveauIntitule = niveau?.intitule,
            message = "Session valide."
        };
    }

    public async Task<bool> RevoquerSessionAsync(string token)
    {
        var principal = _session.ValidateToken(token);
        if (principal == null) return false;

        var mentionId = _session.GetMentionId(principal);
        var niveauId = _session.GetNiveauId(principal);

        if (!mentionId.HasValue || !niveauId.HasValue) return false;

        // Révoquer en désactivant le code associé à cette promotion
        var code = await _db.CodesAccesEtudiants
            .FirstOrDefaultAsync(c => c.mentionId == mentionId.Value && c.niveauId == niveauId.Value && c.estActive);

        if (code == null) return false;

        code.estActive = false;
        code.dateDesactivation = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }

    public bool CodeEstValidePourPromotion(string codeHash, string codeSalt, int mentionId, int niveauId, out CodeAccesEtudiant? code)
    {
        code = _db.CodesAccesEtudiants
            .FirstOrDefault(c => c.mentionId == mentionId && c.niveauId == niveauId && c.estActive);

        if (code == null) return false;
        if (code.dateExpiration.HasValue && code.dateExpiration.Value < DateTime.UtcNow) return false;
        return _session.VerifyCode("", codeHash, codeSalt); // placeholder, utilisé pour structure
    }

    private static AccessCodeDetailDto MapToDetailDto(CodeAccesEtudiant c)
    {
        return new AccessCodeDetailDto
        {
            id = c.id,
            mentionId = c.mentionId,
            mentionNom = c.mention?.nomMent,
            niveauId = c.niveauId,
            niveauIntitule = c.niveau?.intitule,
            estActive = c.estActive,
            dateExpiration = c.dateExpiration,
            dateCreation = c.dateCreation,
            dateDesactivation = c.dateDesactivation,
            dateRenouvellement = c.dateRenouvellement
        };
    }
}
