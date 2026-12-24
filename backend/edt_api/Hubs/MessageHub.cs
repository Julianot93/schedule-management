using edt_api.config;
using edt_api.models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace edt_api.Hubs;

[Authorize]
public class MessageHub : Hub
{
    private readonly AppDbContext _db;

    public MessageHub(AppDbContext db)
    {
        _db = db;
    }

    public override async Task OnConnectedAsync()
    {
        var userId = CurrentUserId();

        if (!string.IsNullOrEmpty(userId))
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"user_{userId}");
        }

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var userId = CurrentUserId();

        if (!string.IsNullOrEmpty(userId))
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"user_{userId}");
        }

        await base.OnDisconnectedAsync(exception);
    }

    public async Task JoinConversation(string peerId)
    {
        var userId = CurrentUserId();

        if (string.IsNullOrEmpty(userId) || string.IsNullOrEmpty(peerId) || userId == peerId)
        {
            return;
        }

        var ids = new[] { userId, peerId }.OrderBy(x => x, StringComparer.Ordinal).ToArray();
        await Groups.AddToGroupAsync(Context.ConnectionId, $"conv_{ids[0]}_{ids[1]}");
    }

    public async Task LeaveConversation(string peerId)
    {
        var userId = CurrentUserId();

        if (string.IsNullOrEmpty(userId) || string.IsNullOrEmpty(peerId))
        {
            return;
        }

        var ids = new[] { userId, peerId }.OrderBy(x => x, StringComparer.Ordinal).ToArray();
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"conv_{ids[0]}_{ids[1]}");
    }

    public async Task StartTyping(string peerId)
    {
        var userId = CurrentUserId();

        if (string.IsNullOrEmpty(userId) || string.IsNullOrEmpty(peerId) || userId == peerId)
        {
            return;
        }

        var name = await GetUserDisplayNameAsync(userId);
        var ids = new[] { userId, peerId }.OrderBy(x => x, StringComparer.Ordinal).ToArray();
        var group = $"conv_{ids[0]}_{ids[1]}";

        await Clients.GroupExcept(group, Context.ConnectionId)
            .SendAsync("UserTypingStart", userId, name);
    }

    public async Task StopTyping(string peerId)
    {
        var userId = CurrentUserId();

        if (string.IsNullOrEmpty(userId) || string.IsNullOrEmpty(peerId))
        {
            return;
        }

        var ids = new[] { userId, peerId }.OrderBy(x => x, StringComparer.Ordinal).ToArray();
        var group = $"conv_{ids[0]}_{ids[1]}";

        await Clients.GroupExcept(group, Context.ConnectionId)
            .SendAsync("UserTypingStop", userId);
    }

    private string? CurrentUserId()
        => Context.User?.FindFirst("userId")?.Value
           ?? Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;

    private async Task<string> GetUserDisplayNameAsync(string userId)
    {
        var user = await _db.Utilisateurs
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.idUt == userId);

        return user == null ? "Utilisateur" : $"{user.prenom} {user.nom}".Trim();
    }
}
