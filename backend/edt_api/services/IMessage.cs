using edt_api.dtos;

namespace edt_api.services;

public interface IMessage
{
    Task<IEnumerable<MessageDto>> GetMessagesByEnseignantAsync(string enseignantId);
    Task<IEnumerable<MessageDto>> GetMessagesByResponsableAsync(string responsableId);
    Task<MessageDto?> GetByIdAsync(string id);
    Task<MessageDto> CreateAsync(CreateMessageDto dto);
    Task<MessageDto> CreateCancellationAsync(CancelCourseDto dto);
    Task<bool> MarkAsReadAsync(string id);
    Task<bool> MarkAsProcessedAsync(string id);

    // Messagerie unifiée par paires (Admin / Responsable / Enseignant)
    Task<string> GetRoleCategoryAsync(string userId);
    Task<IEnumerable<MessageThreadDto>> GetMyMessagesAsync(string userId);
    Task<MessagePeersResponseDto> GetPeersAsync(string userId);
    Task<MessageThreadDto> SendMessageAsync(string expediteurId, SendMessageDto dto);
    Task<bool> MarkAsReadAsync(string id, string userId);
    Task<bool> MarkAsProcessedAsync(string id, string userId, string userCategory);
    Task<bool> IsParticipantAsync(string id, string userId);
    Task<bool> DeleteAsync(string id, string userId);
}
