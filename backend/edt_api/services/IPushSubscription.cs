using edt_api.dtos;
using edt_api.models;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace edt_api.services;

public interface IPushSubscription
{
    Task<PushSubscriptionDto?> SubscribeAsync(string? utilisateurId, string? codeAcces, int? mentionId, int? niveauId, SubscribePushDto dto);
    Task<bool> UnsubscribeAsync(string endpoint, string? utilisateurId = null, string? codeAcces = null, int? mentionId = null, int? niveauId = null);
    Task<IEnumerable<PushSubscriptionDto>> GetByUserAsync(string utilisateurId);
    Task<IEnumerable<PushSubscriptionDto>> GetByCodeAccesAsync(string codeAcces);
    Task<IEnumerable<PushSubscriptionDto>> GetForTargetsAsync(IEnumerable<int>? mentionIds = null, IEnumerable<int>? niveauIds = null, bool includeUserSubs = false);
    Task<IEnumerable<PushSubscriptionDto>> GetAllAsync();
    Task<bool> RemoveExpiredAsync(string endpoint);
}
