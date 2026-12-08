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
    private readonly AppDbContext _db;

    public PublicAccessController(IAccessCodeService service, AppDbContext db)
    {
        _service = service;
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
}
