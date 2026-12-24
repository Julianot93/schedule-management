using System.Security.Claims;
using edt_api.dtos;
using edt_api.services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace edt_api.controllers;

[ApiController]
[Route("api/annonce")]
public class AnnonceController : ControllerBase
{
    private readonly IAnnonce _service;

    public AnnonceController(IAnnonce service)
    {
        _service = service;
    }

    private string? GetCurrentUserId()
        => User.FindFirst("userId")?.Value
           ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

    private string? GetCurrentRole()
        => User.FindFirst(c => c.Type == ClaimTypes.Role || c.Type == "role")?.Value;

    private bool IsAdminLike()
    {
        var role = GetCurrentRole();
        return role == "Admin" || role == "Responsable" || role == "Responsable_planning";
    }

    private static bool IsVisibleToTeacher(AnnonceDto dto)
    {
        return dto.status == "Publié" && (dto.dateExpiration == null || dto.dateExpiration > DateTime.UtcNow);
    }

    [HttpGet]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<ActionResult<IEnumerable<AnnonceDto>>> GetAll()
        => Ok(await _service.GetAllAsync(GetCurrentUserId()));

    [HttpGet("published")]
    [Authorize]
    public async Task<ActionResult<AnnoncePublishedResultDto>> GetPublished(
        [FromQuery] string? search = null,
        [FromQuery] string? type = null,
        [FromQuery] int page = 1,
        [FromQuery] int limit = 10)
        => Ok(await _service.GetPublishedAsync(GetCurrentUserId(), search, type, page, limit));

    [HttpGet("{id}")]
    [Authorize]
    public async Task<ActionResult<AnnonceDto>> GetById(string id)
    {
        var res = await _service.GetByIdAsync(id, GetCurrentUserId());
        if (res == null) return NotFound();
        if (!IsAdminLike() && !IsVisibleToTeacher(res)) return NotFound();
        return Ok(res);
    }

    [HttpPost]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<ActionResult<AnnonceDto>> Create([FromBody] CreateAnnonceDto dto)
    {
        var titre = dto.titre ?? dto.title;
        if (string.IsNullOrWhiteSpace(titre))
        {
            return BadRequest(new { message = "Le titre est requis." });
        }
        var created = await _service.CreateAsync(dto, GetCurrentUserId());
        return CreatedAtAction(nameof(GetById), new { id = created.idAnnonce }, created);
    }

    [HttpPut("{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> Update(string id, [FromBody] UpdateAnnonceDto dto)
    {
        var ok = await _service.UpdateAsync(id, dto);
        return ok ? NoContent() : NotFound();
    }

    [HttpPut("{id}/publish")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> Publish(string id)
    {
        var ok = await _service.PublishAsync(id);
        return ok ? NoContent() : NotFound();
    }

    [HttpPut("{id}/unpublish")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> Unpublish(string id)
    {
        var ok = await _service.UnpublishAsync(id);
        return ok ? NoContent() : NotFound();
    }

    [HttpPut("{id}/archive")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> Archive(string id)
    {
        var ok = await _service.ArchiveAsync(id);
        return ok ? NoContent() : NotFound();
    }

    [HttpPost("{id}/view")]
    [Authorize]
    public async Task<ActionResult> MarkViewed(string id)
    {
        var userId = GetCurrentUserId();
        if (string.IsNullOrEmpty(userId)) return Unauthorized();

        var dto = await _service.GetByIdAsync(id, userId);
        if (dto == null) return NotFound();
        if (!IsAdminLike() && !IsVisibleToTeacher(dto)) return NotFound();

        var vues = await _service.MarkViewedAsync(id, userId);
        if (vues == null) return NotFound();
        return Ok(new { vues });
    }

    [HttpDelete("{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> Delete(string id)
    {
        var ok = await _service.DeleteAsync(id);
        return ok ? NoContent() : NotFound();
    }
}
