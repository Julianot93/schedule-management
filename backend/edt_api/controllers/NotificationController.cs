using edt_api.dtos;
using edt_api.models;
using edt_api.services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace edt_api.controllers;

[ApiController]
[Route("api/notifications")]
[Authorize]
public class NotificationController : ControllerBase
{
    private readonly INotification _notificationService;
    private readonly IPushSubscription _pushSubscriptionService;
    private readonly IPushNotificationService _pushService;

    public NotificationController(
        INotification notificationService,
        IPushSubscription pushSubscriptionService,
        IPushNotificationService pushService)
    {
        _notificationService = notificationService;
        _pushSubscriptionService = pushSubscriptionService;
        _pushService = pushService;
    }

    private string GetUserId()
    {
        return User.FindFirst("userId")?.Value
            ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? string.Empty;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<NotificationDto>>> GetMyNotifications([FromQuery] string? filter = null)
    {
        var userId = GetUserId();
        if (string.IsNullOrEmpty(userId)) return Unauthorized();
        var notifications = await _notificationService.GetByUserAsync(userId, filter);
        return Ok(notifications);
    }

    [HttpGet("unread-count")]
    public async Task<ActionResult<int>> GetUnreadCount()
    {
        var userId = GetUserId();
        if (string.IsNullOrEmpty(userId)) return Unauthorized();
        var count = await _notificationService.GetUnreadCountAsync(userId);
        return Ok(count);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<NotificationDto>> GetById(string id)
    {
        var userId = GetUserId();
        if (string.IsNullOrEmpty(userId)) return Unauthorized();
        var notification = await _notificationService.GetByIdAsync(id, userId);
        return notification == null ? NotFound() : Ok(notification);
    }

    [HttpPut("{id}/read")]
    public async Task<IActionResult> MarkAsRead(string id)
    {
        var userId = GetUserId();
        if (string.IsNullOrEmpty(userId)) return Unauthorized();
        var ok = await _notificationService.MarkAsReadAsync(id, userId);
        return ok ? NoContent() : NotFound();
    }

    [HttpPut("read-all")]
    public async Task<IActionResult> MarkAllAsRead()
    {
        var userId = GetUserId();
        if (string.IsNullOrEmpty(userId)) return Unauthorized();
        await _notificationService.MarkAllAsReadAsync(userId);
        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        var userId = GetUserId();
        if (string.IsNullOrEmpty(userId)) return Unauthorized();
        var ok = await _notificationService.DeleteAsync(id, userId);
        return ok ? NoContent() : NotFound();
    }

    [HttpPost]
    [Authorize(Policy = "AdminOnly")]
    public async Task<ActionResult<NotificationDto>> Create([FromBody] CreateNotificationDto dto)
    {
        var created = await _notificationService.CreateAsync(dto);

        if (!string.IsNullOrEmpty(dto.utilisateurId))
        {
            var subs = await _pushSubscriptionService.GetByUserAsync(dto.utilisateurId);
            var subList = subs.Select(s => new PushSubscription
            {
                endpoint = s.endpoint,
                p256dh = s.p256dh,
                auth = s.auth
            }).ToList();
            await _pushService.SendToUserAsync(dto.utilisateurId, dto.titre, dto.contenu, dto.lien, subList);
        }

        return CreatedAtAction(nameof(GetById), new { id = created.idNotification }, created);
    }

    [HttpPost("broadcast")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> Broadcast([FromBody] CreateNotificationDto dto)
    {
        var created = await _notificationService.CreateAsync(dto);

        var allSubs = await _pushSubscriptionService.GetAllAsync();
        var subList = allSubs.Select(s => new PushSubscription
        {
            endpoint = s.endpoint,
            p256dh = s.p256dh,
            auth = s.auth
        }).ToList();

        foreach (var sub in subList.GroupBy(s => s.utilisateurId))
        {
            await _pushService.SendToUserAsync(sub.Key, dto.titre, dto.contenu, dto.lien, sub.ToList());
        }

        return Ok(new { id = created.idNotification });
    }
}
