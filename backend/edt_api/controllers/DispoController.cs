using edt_api.dtos;
using edt_api.services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace edt_api.controllers;

[ApiController]
[Route("api/disponibilite")]
[Authorize]
public class DispoController: ControllerBase
{
    private readonly IDisponibilite _service;

    public DispoController(IDisponibilite service)
    {
        _service = service;
    }

    private string? GetCurrentUserId()
        => User.FindFirst("userId")?.Value
           ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

    [HttpGet("{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<ActionResult<IEnumerable<DispoDto>>> GetAll(string id, [FromQuery] string week)
        => Ok(await _service.GetAllAsync(id, week));

    [HttpGet("filter/{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<ActionResult<DispoDto>> GetById(string id)
    {
        var res = await _service.GetByIdAsync(id);
        return res == null ? NotFound() : Ok(res);
    }

    [HttpPost]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<ActionResult<DispoDto>> Create([FromBody] CreateDispoDto dto)
    {
        var created = await _service.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = created.idDispo }, created);
    }

    [HttpPut("{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> Update(string id, UpdateDispoDto dto)
    {
        var ok = await _service.UpdateAsync(id, dto);
        return ok ? NoContent() : NotFound();
    }

    [HttpDelete("{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> Delete(string id)
    {
        var ok = await _service.DeleteAsync(id);
        return ok ? NoContent() : NotFound();
    }

    // --- Espace enseignant : seules les disponibilités du connecté ---
    // (routes littérales « teacher » prioritaires sur les routes {id})

    [HttpGet("teacher")]
    [Authorize(Policy = "TeacherOnly")]
    public async Task<IActionResult> GetTeacher([FromQuery] string? week)
    {
        var enseignantId = GetCurrentUserId();
        if (enseignantId == null) return Unauthorized();
        return Ok(await _service.GetTeacherAsync(enseignantId, week));
    }

    [HttpPost("teacher")]
    [Authorize(Policy = "TeacherOnly")]
    public async Task<IActionResult> CreateTeacher([FromBody] TeacherCreateDispoDto dto)
    {
        var enseignantId = GetCurrentUserId();
        if (enseignantId == null) return Unauthorized();
        if (dto.hDeb >= dto.hFin)
            return BadRequest(new { message = "L'heure de fin doit être postérieure à l'heure de début." });

        try
        {
            var created = await _service.CreateTeacherAsync(enseignantId, dto);
            return StatusCode(201, created);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPut("teacher/{id}")]
    [Authorize(Policy = "TeacherOnly")]
    public async Task<IActionResult> UpdateTeacher(string id, [FromBody] TeacherCreateDispoDto dto)
    {
        var enseignantId = GetCurrentUserId();
        if (enseignantId == null) return Unauthorized();
        if (dto.hDeb >= dto.hFin)
            return BadRequest(new { message = "L'heure de fin doit être postérieure à l'heure de début." });

        try
        {
            var updated = await _service.UpdateTeacherAsync(enseignantId, id, dto);
            return updated == null ? NotFound(new { message = "Disponibilité introuvable." }) : Ok(updated);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpDelete("teacher/{id}")]
    [Authorize(Policy = "TeacherOnly")]
    public async Task<IActionResult> DeleteTeacher(string id)
    {
        var enseignantId = GetCurrentUserId();
        if (enseignantId == null) return Unauthorized();
        var ok = await _service.DeleteTeacherAsync(enseignantId, id);
        return ok ? NoContent() : NotFound(new { message = "Disponibilité introuvable." });
    }

    [HttpGet("deleted")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> GetDeleted()
        => Ok(await _service.GetDeletedAsync());

    [HttpPut("restore/{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> Restore(string id)
    {
        var ok = await _service.RestoreAsync(id);
        return ok ? NoContent() : NotFound();
    }

    [HttpDelete("permanent/{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> PermanentDelete(string id)
    {
        var ok = await _service.PermanentDeleteAsync(id);
        return ok ? NoContent() : NotFound();
    }
}
