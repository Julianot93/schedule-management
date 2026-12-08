using edt_api.dtos;
using edt_api.services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace edt_api.controllers;

[ApiController]
[Route("api/publication")]
public class PublicationController : ControllerBase
{
    private readonly IPublication _service;

    public PublicationController(IPublication service)
    {
        _service = service;
    }

    [HttpGet]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<ActionResult<IEnumerable<PublicationDto>>> GetAll()
        => Ok(await _service.GetAllAsync());

    [HttpGet("published")]
    [AllowAnonymous]
    public async Task<ActionResult<IEnumerable<PublicationDto>>> GetPublished()
        => Ok(await _service.GetPublishedAsync());

    [HttpGet("{id}")]
    [AllowAnonymous]
    public async Task<ActionResult<PublicationDto>> GetById(string id)
    {
        var res = await _service.GetByIdAsync(id);
        return res == null ? NotFound() : Ok(res);
    }

    [HttpPost]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<ActionResult<PublicationDto>> Create([FromBody] CreatePublicationDto dto)
    {
        var created = await _service.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = created.idPublication }, created);
    }

    [HttpPut("{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> Update(string id, [FromBody] UpdatePublicationDto dto)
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

    [HttpDelete("{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> Delete(string id)
    {
        var ok = await _service.DeleteAsync(id);
        return ok ? NoContent() : NotFound();
    }
}