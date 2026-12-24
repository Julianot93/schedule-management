using edt_api.config;
using edt_api.dtos;
using edt_api.Hubs;
using edt_api.models;
using edt_api.services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace edt_api.controllers;

[ApiController]
[Route("api/messages")]
[Authorize]
public class MessageController : ControllerBase
{
    private readonly IMessage _service;
    private readonly IHubContext<MessageHub> _hub;
    private readonly AppDbContext _db;

    public MessageController(IMessage service, IHubContext<MessageHub> hub, AppDbContext db)
    {
        _service = service;
        _hub = hub;
        _db = db;
    }

    private string? CurrentUserId()
        => User.FindFirst("userId")?.Value
           ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

    [HttpGet("enseignant/{enseignantId}")]
    public async Task<ActionResult<IEnumerable<MessageDto>>> GetByEnseignant(string enseignantId)
    {
        var uid = CurrentUserId();
        if (string.IsNullOrEmpty(uid)) return Unauthorized("Utilisateur non identifié");
        var category = await _service.GetRoleCategoryAsync(uid);
        if (uid != enseignantId && category is not ("Admin" or "Responsable"))
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Accès refusé." });
        return Ok(await _service.GetMessagesByEnseignantAsync(enseignantId));
    }

    [HttpGet("responsable/{responsableId}")]
    public async Task<ActionResult<IEnumerable<MessageDto>>> GetByResponsable(string responsableId)
    {
        var uid = CurrentUserId();
        if (string.IsNullOrEmpty(uid)) return Unauthorized("Utilisateur non identifié");
        var category = await _service.GetRoleCategoryAsync(uid);
        if (uid != responsableId && category != "Admin")
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Accès refusé." });
        return Ok(await _service.GetMessagesByResponsableAsync(responsableId));
    }

    [HttpGet("responsable/me")]
    public async Task<ActionResult<IEnumerable<MessageDto>>> GetMyMessages()
    {
        var responsableId = CurrentUserId();
        if (string.IsNullOrEmpty(responsableId))
            return Unauthorized("Utilisateur non identifié");

        var messages = await _service.GetMessagesByResponsableAsync(responsableId);
        return Ok(messages);
    }

    [HttpGet("me")]
    public async Task<ActionResult<IEnumerable<MessageThreadDto>>> GetMyThreadMessages()
    {
        var uid = CurrentUserId();
        if (string.IsNullOrEmpty(uid)) return Unauthorized("Utilisateur non identifié");
        return Ok(await _service.GetMyMessagesAsync(uid));
    }

    [HttpGet("peers")]
    public async Task<ActionResult<MessagePeersResponseDto>> GetPeers()
    {
        var uid = CurrentUserId();
        if (string.IsNullOrEmpty(uid)) return Unauthorized("Utilisateur non identifié");
        return Ok(await _service.GetPeersAsync(uid));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<MessageDto>> GetById(string id)
    {
        var uid = CurrentUserId();
        if (string.IsNullOrEmpty(uid)) return Unauthorized("Utilisateur non identifié");
        if (!await _service.IsParticipantAsync(id, uid)) return NotFound();
        var message = await _service.GetByIdAsync(id);
        return message == null ? NotFound() : Ok(message);
    }

    [HttpPost]
    public async Task<ActionResult> Create([FromBody] SendMessageDto dto)
    {
        // Flux unifié par destinataire (Admin / Responsable / Enseignant)
        if (!string.IsNullOrWhiteSpace(dto.destinataireId))
        {
            var uid = CurrentUserId();
            if (string.IsNullOrEmpty(uid)) return Unauthorized("Utilisateur non identifié");
            try
            {
            var created = await _service.SendMessageAsync(uid, dto);
            var recipientId = created.destinataireId;

            if (!string.IsNullOrEmpty(recipientId))
            {
                var forRecipient = new MessageThreadDto
                {
                    idMes = created.idMes,
                    dateMes = created.dateMes,
                    texte = created.texte,
                    statusMes = created.statusMes,
                    type = created.type,
                    edtId = created.edtId,
                    reason = created.reason,
                    cancellationDate = created.cancellationDate,
                    expediteurId = created.expediteurId,
                    expediteurNom = created.expediteurNom,
                    expediteurRole = created.expediteurRole,
                    destinataireId = created.destinataireId,
                    destinataireNom = created.destinataireNom,
                    destinataireRole = created.destinataireRole,
                    isOutbound = false
                };

                await _hub.Clients.Group($"user_{recipientId}").SendAsync("ReceiveMessage", forRecipient);
            }

            return Created($"/api/messages/{created.idMes}", created);
            }
            catch (InvalidOperationException ex)
            {
                return StatusCode(StatusCodes.Status403Forbidden, new { message = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // Flux historique (enseignantId + responsableId explicites)
        var legacy = new CreateMessageDto(
            dto.texte ?? string.Empty,
            string.IsNullOrWhiteSpace(dto.type) ? "general" : dto.type,
            dto.edtId,
            dto.reason,
            dto.cancellationDate,
            dto.enseignantId ?? string.Empty,
            dto.responsableId ?? string.Empty);
        var message = await _service.CreateAsync(legacy);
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
        var uid = CurrentUserId();
        if (string.IsNullOrEmpty(uid)) return Unauthorized("Utilisateur non identifié");
        try
        {
            var ok = await _service.MarkAsReadAsync(id, uid);
            if (!ok) return NotFound();

            await NotifyParticipantsAsync(id, uid, "MessageRead");
            return NoContent();
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = ex.Message });
        }
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        var uid = CurrentUserId();
        if (string.IsNullOrEmpty(uid)) return Unauthorized("Utilisateur non identifié");
        try
        {
            var ok = await _service.DeleteAsync(id, uid);
            return ok ? NoContent() : NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = ex.Message });
        }
    }

    [HttpPut("{id}/processed")]
    public async Task<IActionResult> MarkAsProcessed(string id)
    {
        var uid = CurrentUserId();
        if (string.IsNullOrEmpty(uid)) return Unauthorized("Utilisateur non identifié");
        try
        {
            var category = await _service.GetRoleCategoryAsync(uid);
            var ok = await _service.MarkAsProcessedAsync(id, uid, category);
            if (!ok) return NotFound();

            await NotifyParticipantsAsync(id, uid, "MessageProcessed");

            return NoContent();
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = ex.Message });
        }
    }

    private async Task NotifyParticipantsAsync(string messageId, string readerId, string eventName)
    {
        var m = await _db.Messages.AsNoTracking().FirstOrDefaultAsync(x => x.idMes == messageId);
        if (m == null) return;

        var others = new HashSet<string>();
        void Consider(string? id)
        {
            if (!string.IsNullOrEmpty(id) && id != readerId)
            {
                others.Add(id);
            }
        }

        Consider(m.expediteurId);
        Consider(m.destinataireId);
        Consider(m.enseignantId);
        Consider(m.responsableId);

        foreach (var other in others)
        {
            await _hub.Clients.Group($"user_{other}").SendAsync(eventName, messageId, readerId);
        }
    }
}
