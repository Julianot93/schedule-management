namespace edt_api.dtos;

public record MessageDto(string idMes, DateTime dateMes, string texte, string statusMes, string type, string? edtId, string? reason, DateTime? cancellationDate, string enseignantId, string nomEns, string prenomEns, string responsableId);
public record CreateMessageDto(string texte, string type, string? edtId, string? reason, DateTime? cancellationDate, string enseignantId, string responsableId);
public record CancelCourseDto(string edtId, string reason, string enseignantId);