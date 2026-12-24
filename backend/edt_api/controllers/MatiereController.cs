using edt_api.dtos;
using edt_api.services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace edt_api.controllers;

[ApiController]
[Route("api/matiere")]
[Authorize]
public class MatiereController: ControllerBase
{
    private readonly IMatiere _service;

    public MatiereController(IMatiere service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<MatiereDto>>> GetAll()
        => Ok(await _service.GetAllAsync());

    [HttpGet("{id}")]
    public async Task<ActionResult<MatiereDto>> GetById(string id)
    {
        var res = await _service.GetByIdAsync(id);
        return res == null ? NotFound() : Ok(res);
    }

    [HttpPost]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<ActionResult<MatiereDto>> Create([FromBody] CreateMatiereDto dto)
    {
       var created = await _service.AddAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = created.id }, created);
    }
    
    [HttpPut("{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> Update(string id, UpdateMatiereDto dto)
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