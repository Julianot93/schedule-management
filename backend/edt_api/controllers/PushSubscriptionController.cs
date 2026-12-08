using edt_api.dtos;
using edt_api.models;
using edt_api.services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace edt_api.controllers;

[ApiController]
[Route("api/push")]
[Authorize]
public class PushSubscriptionController : ControllerBase
{
    private readonly IPushSubscription _pushSubscriptionService;
    private readonly IPushNotificationService _pushService;

    public PushSubscriptionController(
        IPushSubscription pushSubscriptionService,
        IPushNotificationService pushService)
    {
        _pushSubscriptionService = pushSubscriptionService;
        _pushService = pushService;
    }

    private string GetUserId()
    {
        return User.FindFirst("userId")?.Value
            ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? string.Empty;
    }

    [HttpGet("vapid-public-key")]
    public ActionResult<VapidPublicKeyDto> GetVapidPublicKey()
    {
        return Ok(new VapidPublicKeyDto { publicKey = _pushService.GetPublicKey() });
    }

    [HttpPost("subscribe")]
    public async Task<ActionResult<PushSubscriptionDto>> Subscribe([FromBody] SubscribePushDto dto)
    {
        var userId = GetUserId();
        var isAuthenticated = !string.IsNullOrEmpty(userId);

        if (string.IsNullOrEmpty(dto.endpoint) || string.IsNullOrEmpty(dto.p256dh) || string.IsNullOrEmpty(dto.auth))
        {
            return BadRequest(new { message = "Données d'abonnement incomplètes." });
        }

        // Utilisateurs authentifiés (responsables/enseignants/admins) -> userId
        // Étudiants (code d'accès partagé) -> codeAcces + mentionId/niveauId
        string? subUserId = isAuthenticated ? userId : null;

        var subscription = await _pushSubscriptionService.SubscribeAsync(
            subUserId,
            dto.codeAcces,
            dto.mentionId,
            dto.niveauId,
            dto);

        return subscription == null ? BadRequest() : Ok(subscription);
    }

    [HttpDelete("subscribe")]
    public async Task<IActionResult> Unsubscribe([FromQuery] string endpoint)
    {
        var userId = GetUserId();
        var isAuthenticated = !string.IsNullOrEmpty(userId);
        string? subUserId = isAuthenticated ? userId : null;

        if (string.IsNullOrEmpty(endpoint)) return BadRequest();

        var ok = await _pushSubscriptionService.UnsubscribeAsync(endpoint, subUserId);
        return ok ? NoContent() : NotFound();
    }

    [HttpGet("subscriptions")]
    public async Task<ActionResult<IEnumerable<PushSubscriptionDto>>> GetMySubscriptions()
    {
        var userId = GetUserId();
        if (string.IsNullOrEmpty(userId)) return Unauthorized();
        var subs = await _pushSubscriptionService.GetByUserAsync(userId);
        return Ok(subs);
    }

    [HttpGet("subscriptions-by-code")]
    public async Task<ActionResult<IEnumerable<PushSubscriptionDto>>> GetSubscriptionsByCode([FromQuery] string codeAcces)
    {
        if (string.IsNullOrEmpty(codeAcces)) return BadRequest();
        var subs = await _pushSubscriptionService.GetByCodeAccesAsync(codeAcces);
        return Ok(subs);
    }

    [HttpPost("test")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> TestPush([FromQuery] string utilisateurId, [FromQuery] string? titre = null, [FromQuery] string? contenu = null)
    {
        if (string.IsNullOrEmpty(utilisateurId)) return BadRequest(new { message = "utilisateurId requis" });

        var subs = await _pushSubscriptionService.GetByUserAsync(utilisateurId);
        var subList = subs.Select(s => new PushSubscription
        {
            endpoint = s.endpoint,
            p256dh = s.p256dh,
            auth = s.auth,
            utilisateurId = s.utilisateurId
        }).ToList();

        await _pushService.SendToUserAsync(utilisateurId, titre ?? "Test SchedConnect", contenu ?? "Ceci est une notification de test.", null, subList);

        return Ok(new { sent = subList.Count });
    }
}
