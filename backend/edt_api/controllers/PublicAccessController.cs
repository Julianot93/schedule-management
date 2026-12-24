using edt_api.config;
using edt_api.dtos;
using edt_api.services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace edt_api.controllers;

[ApiController]
[Route("api/public-access")]
public class PublicAccessController : ControllerBase
{
    private readonly IAccessCodeService _service;
    private readonly IAnnonce _annonces;
    private readonly AppDbContext _db;

    public PublicAccessController(IAccessCodeService service, IAnnonce annonces, AppDbContext db)
    {
        _service = service;
        _annonces = annonces;
        _db = db;
    }

    [HttpGet("references")]
    public async Task<ActionResult> GetReferences()
    {
        var mentions = await _db.Mentions
            .Where(m => !m.IsDeleted)
            .OrderBy(m => m.nomMent)
            .Select(m => new { id = m.idMent, nom = m.nomMent })
            .ToListAsync();

        var niveaux = await _db.Niveaux
            .Where(n => !n.IsDeleted)
            .OrderBy(n => n.idNiv)
            .Select(n => new { id = n.idNiv, intitule = n.intitule })
            .ToListAsync();

        return Ok(new { mentions, niveaux });
    }

    [HttpPost("validate")]
    public async Task<ActionResult<AccessCodeValidateResponse>> Validate([FromBody] AccessCodeValidateRequest dto)
    {
        var reponse = await _service.ValiderCodeAsync(dto.mentionId, dto.niveauId, dto.accessCode);
        if (!reponse.estValide)
            return BadRequest(reponse);
        return Ok(reponse);
    }

    [HttpGet("session/verify")]
    public async Task<ActionResult<AccessSessionVerifyResponse>> VerifySession()
    {
        var token = Request.Cookies["access_session"];
        if (string.IsNullOrEmpty(token))
        {
            var authHeader = Request.Headers.Authorization.ToString();
            if (authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
            {
                token = authHeader["Bearer ".Length..].Trim();
            }
        }

        if (string.IsNullOrEmpty(token))
            return Unauthorized(new AccessSessionVerifyResponse { estValide = false, message = "Aucune session." });

        var reponse = await _service.VerifierSessionAsync(token);
        if (!reponse.estValide)
            return Unauthorized(reponse);
        return Ok(reponse);
    }

    [HttpPost("session/revoke")]
    public async Task<ActionResult> RevokeSession()
    {
        var token = Request.Cookies["access_session"];
        if (string.IsNullOrEmpty(token))
        {
            var authHeader = Request.Headers.Authorization.ToString();
            if (authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
            {
                token = authHeader["Bearer ".Length..].Trim();
            }
        }

        if (string.IsNullOrEmpty(token))
            return NoContent();

        await _service.RevoquerSessionAsync(token);
        Response.Cookies.Delete("access_session");
        return NoContent();
    }

    private string? ExtractAccessToken()
    {
        var token = Request.Cookies["access_session"];
        if (!string.IsNullOrEmpty(token)) return token;
        var authHeader = Request.Headers.Authorization.ToString();
        if (authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            token = authHeader["Bearer ".Length..].Trim();
            if (!string.IsNullOrEmpty(token)) return token;
        }
        return null;
    }

    private async Task<(int mentionId, int niveauId, string mentionNom, string niveauIntitule)?> TryGetAccessSession()
    {
        var token = ExtractAccessToken();
        if (string.IsNullOrEmpty(token)) return null;

        var session = await _service.VerifierSessionAsync(token);
        if (!session.estValide || !session.mentionId.HasValue || !session.niveauId.HasValue) return null;

        return (session.mentionId.Value, session.niveauId.Value,
            session.mentionNom ?? string.Empty, session.niveauIntitule ?? string.Empty);
    }

    private static string PortalUserKey(int mentionId, int niveauId) => $"portal:{mentionId}:{niveauId}";

    private static bool IsTargeted(AnnonceDto dto, string mentionNom, string niveauNom)
    {
        bool CsvContains(string csv, string name)
            => string.IsNullOrWhiteSpace(csv)
               || csv.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                     .Any(v => string.Equals(v, name, StringComparison.OrdinalIgnoreCase));

        return CsvContains(dto.mentionIds, mentionNom) && CsvContains(dto.niveauIds, niveauNom);
    }

    [HttpGet("announcements")]
    public async Task<ActionResult<AnnoncePublishedResultDto>> GetAnnouncements(
        [FromQuery] string? search = null,
        [FromQuery] string? type = null,
        [FromQuery] int page = 1,
        [FromQuery] int limit = 20)
    {
        var session = await TryGetAccessSession();
        if (session == null)
            return Unauthorized(new { message = "Session invalide ou expirée. Veuillez saisir un nouveau code d'accès." });

        var result = await _annonces.GetPublishedForPortalAsync(
            session.Value.mentionNom, session.Value.niveauIntitule,
            PortalUserKey(session.Value.mentionId, session.Value.niveauId),
            search, type, page, limit);
        return Ok(result);
    }

    [HttpPost("announcements/{id}/view")]
    public async Task<ActionResult> MarkAnnouncementViewed(string id)
    {
        var session = await TryGetAccessSession();
        if (session == null)
            return Unauthorized(new { message = "Session invalide ou expirée." });

        var key = PortalUserKey(session.Value.mentionId, session.Value.niveauId);
        var dto = await _annonces.GetByIdAsync(id, key);
        if (dto == null || dto.status != "Publié"
            || (dto.dateExpiration != null && dto.dateExpiration <= DateTime.UtcNow)
            || !IsTargeted(dto, session.Value.mentionNom, session.Value.niveauIntitule))
        {
            return NotFound();
        }

        var vues = await _annonces.MarkViewedAsync(id, key);
        if (vues == null) return NotFound();
        return Ok(new { vues });
    }

    [HttpGet("schedule")]
    public async Task<ActionResult<IEnumerable<StudentScheduleDto>>> GetSchedule([FromQuery] string? week = null)
    {
        var session = await TryGetAccessSession();
        if (session == null)
            return Unauthorized(new { message = "Session invalide ou expirée. Veuillez saisir un nouveau code d'accès." });

        var query = _db.Edts
            .AsNoTracking()
            .Include(e => e.matiere)
            .Include(e => e.enseignant)
            .Include(e => e.salle)
            .Include(e => e.anneeScolaire)
            .Where(e => e.mentionId == session.Value.mentionId
                        && e.niveauId == session.Value.niveauId
                        && e.anneeScolaire.status == "Active");

        if (!string.IsNullOrWhiteSpace(week))
        {
            query = query.Where(e => e.semaine == week);
        }

        var result = await query
            .OrderBy(e => e.jour)
            .ThenBy(e => e.hDeb)
            .ThenBy(e => e.hFin)
            .ToListAsync();

        // Espace étudiant : seuls les cours inclus dans une publication
        // au statut « Publié » sont visibles (même règle que l'espace enseignant).
        var publishedEdtIds = await _db.Publications
            .AsNoTracking()
            .Where(p => p.status == "Publié")
            .Select(p => p.edtIds)
            .ToListAsync();
        var publishedSet = new HashSet<string>(publishedEdtIds.SelectMany(ids =>
            (ids ?? string.Empty).Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)));

        var schedule = result
            .Where(e => publishedSet.Contains(e.numEd))
            .Select(e => new StudentScheduleDto
            {
                numEd = e.numEd,
                jour = e.jour,
                hDeb = e.hDeb,
                hFin = e.hFin,
                type = e.type,
                semaine = e.semaine,
                disponibilite = e.disponibilite,
                mentionId = e.mentionId,
                mentionNom = e.mention?.nomMent ?? session.Value.mentionNom,
                niveauId = e.niveauId,
                niveauIntitule = e.niveau?.intitule ?? session.Value.niveauIntitule,
                matiereId = e.matiereId,
                nomMatiere = e.matiere?.nomMat ?? string.Empty,
                enseignantId = e.enseignantId,
                enseignantNom = e.enseignant != null ? $"{e.enseignant.prenom} {e.enseignant.nom}".Trim() : string.Empty,
                salleId = e.salleId,
                nomSalle = e.salle?.nomSalle ?? string.Empty
            })
            .ToList();

        return Ok(schedule);
    }
}
