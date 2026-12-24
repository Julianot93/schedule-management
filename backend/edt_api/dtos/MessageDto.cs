namespace edt_api.dtos;

public record MessageDto(string idMes, DateTime dateMes, string texte, string statusMes, string type, string? edtId, string? reason, DateTime? cancellationDate, string enseignantId, string nomEns, string prenomEns, string responsableId);
public record CreateMessageDto(string texte, string type, string? edtId, string? reason, DateTime? cancellationDate, string enseignantId, string responsableId);
public record CancelCourseDto(string edtId, string reason, string enseignantId);

public class SendMessageDto
{
    public string? destinataireId { get; set; }
    public string? texte { get; set; }
    public string? type { get; set; }
    public string? edtId { get; set; }
    public string? reason { get; set; }
    public DateTime? cancellationDate { get; set; }
    public string? enseignantId { get; set; }
    public string? responsableId { get; set; }
}

public class MessageThreadDto
{
    public string idMes { get; set; } = string.Empty;
    public DateTime dateMes { get; set; }
    public string texte { get; set; } = string.Empty;
    public string statusMes { get; set; } = string.Empty;
    public string type { get; set; } = string.Empty;
    public string? edtId { get; set; }
    public string? reason { get; set; }
    public DateTime? cancellationDate { get; set; }
    public string? expediteurId { get; set; }
    public string? expediteurNom { get; set; }
    public string? expediteurRole { get; set; }
    public string? destinataireId { get; set; }
    public string? destinataireNom { get; set; }
    public string? destinataireRole { get; set; }
    public bool isOutbound { get; set; }
}

public class MessagePeerDto
{
    public string id { get; set; } = string.Empty;
    public string nom { get; set; } = string.Empty;
    public string prenom { get; set; } = string.Empty;
    public string role { get; set; } = string.Empty;
    public string? email { get; set; }
}

public class MessagePeersResponseDto
{
    public string myRole { get; set; } = string.Empty;
    public string myCategory { get; set; } = string.Empty;
    public List<MessagePeerDto> peers { get; set; } = new();
}