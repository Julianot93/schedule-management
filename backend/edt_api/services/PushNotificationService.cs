using System.Text.Json;
using edt_api.config;
using edt_api.models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace edt_api.services;

public class VapidSettings
{
    public string PublicKey { get; set; } = string.Empty;
    public string PrivateKey { get; set; } = string.Empty;
    public string Subject { get; set; } = "mailto:admin@schedconnect.local";
}

public interface IPushNotificationService
{
    Task SendToSubscriptionAsync(PushSubscription subscription, string titre, string contenu, string? lien = null);
    Task SendToUserAsync(string? utilisateurId, string titre, string contenu, string? lien = null, IEnumerable<PushSubscription>? subscriptions = null);
    string GetPublicKey();
}

public class PushNotificationService : IPushNotificationService
{
    private readonly AppDbContext _db;
    private readonly VapidSettings _vapid;

    public PushNotificationService(AppDbContext db, IOptions<VapidSettings> vapid)
    {
        _db = db;
        _vapid = vapid.Value;
    }

    public string GetPublicKey() => _vapid.PublicKey;

    public async Task SendToSubscriptionAsync(PushSubscription subscription, string titre, string contenu, string? lien = null)
    {
        try
        {
            var vapidDetails = new WebPush.VapidDetails(_vapid.Subject, _vapid.PublicKey, _vapid.PrivateKey);
            var webPushClient = new WebPush.WebPushClient();

            var payload = JsonSerializer.Serialize(new
            {
                titre,
                contenu,
                lien,
                timestamp = DateTime.UtcNow.ToString("o"),
                url = lien
            });

            await webPushClient.SendNotificationAsync(
                new WebPush.PushSubscription
                {
                    Endpoint = subscription.endpoint,
                    P256DH = subscription.p256dh,
                    Auth = subscription.auth
                },
                payload,
                vapidDetails);
        }
        catch (WebPush.WebPushException ex) when (ex.StatusCode == System.Net.HttpStatusCode.Gone
            || ex.StatusCode == System.Net.HttpStatusCode.NotFound)
        {
            await _db.PushSubscriptions
                .Where(p => p.endpoint == subscription.endpoint)
                .ExecuteDeleteAsync();
            await _db.SaveChangesAsync();
        }
        catch
        {
            // Erreur d'envoi non critique, on ignore
        }
    }

    public async Task SendToUserAsync(string? utilisateurId, string titre, string contenu, string? lien = null, IEnumerable<PushSubscription>? subscriptions = null)
    {
        var subs = subscriptions ?? await _db.PushSubscriptions
            .AsNoTracking()
            .Where(p => p.utilisateurId == utilisateurId)
            .ToListAsync();

        foreach (var sub in subs)
        {
            await SendToSubscriptionAsync(sub, titre, contenu, lien);
        }
    }
}
