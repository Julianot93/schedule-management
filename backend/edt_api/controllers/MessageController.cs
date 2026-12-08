using edt_api.dtos;
using edt_api.services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace edt_api.controllers;

[ApiController]
[Route("api/messages")]
[Authorize]
public class MessageController : ControllerBase
{
    private readonly IMessage _service;

    public MessageController(IMessage service)
    {
        _service = service;
    }

    [HttpGet("enseignant/{enseignantId}")]
    public async Task<ActionResult<IEnumerable<MessageDto>>> GetByEnseignant(string enseignantId)
        => Ok(await _service.GetMessagesByEnseignantAsync(enseignantId));

    [HttpGet("responsable/{responsableId}")]
    public async Task<ActionResult<IEnumerable<MessageDto>>> GetByResponsable(string responsableId)
        => Ok(await _service.GetMessagesByResponsableAsync(responsableId));

    [HttpGet("responsable/me")]
    public async Task<ActionResult<IEnumerable<MessageDto>>> GetMyMessages()
    {
        var responsableId = User.FindFirst("userId")?.Value 
            ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        
        if (string.IsNullOrEmpty(responsableId))
            return Unauthorized("Utilisateur non identifié");

        var messages = await _service.GetMessagesByResponsableAsync(responsableId);
        return Ok(messages);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<MessageDto>> GetById(string id)
    {
        var message = await _service.GetByIdAsync(id);
        return message == null ? NotFound() : Ok(message);
    }

    [HttpPost]
    public async Task<ActionResult<MessageDto>> Create([FromBody] CreateMessageDto dto)
    {
        var message = await _service.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = message.idMes }, message);
    }

    [HttpPost("cancel-course")]
    public async Task<ActionResult<MessageDto>> CancelCourse([FromBody] CancelCourseDto dto)
    {
        try
        {
            var message = await _service.CreateCancellationAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = message.idMes }, message);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("{id}/read")]
    public async Task<IActionResult> MarkAsRead(string id)
    {
        var ok = await _service.MarkAsReadAsync(id);
        return ok ? NoContent() : NotFound();
    }

    [HttpPut("{id}/processed")]
    public async Task<IActionResult> MarkAsProcessed(string id)
    {
        var ok = await _service.MarkAsProcessedAsync(id);
        return ok ? NoContent() : NotFound();
    }
}