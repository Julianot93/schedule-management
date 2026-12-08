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
}