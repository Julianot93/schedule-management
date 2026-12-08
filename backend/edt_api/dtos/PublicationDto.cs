namespace edt_api.dtos;

public class PublicationDto
{
    public string idPublication { get; set; } = string.Empty;
    public DateOnly dateDebut { get; set; }
    public DateOnly dateFin { get; set; }
    public string semaine { get; set; } = string.Empty;
    public string status { get; set; } = string.Empty;
    public string mentionIds { get; set; } = string.Empty;
    public string niveauIds { get; set; } = string.Empty;
    public string edtIds { get; set; } = string.Empty;
    public string? pdfPath { get; set; }
    public DateTime created_at { get; set; }
    public DateTime? published_at { get; set; }
    public DateTime? updated_at { get; set; }
}

public class CreatePublicationDto
{
    public DateOnly dateDebut { get; set; }
    public DateOnly dateFin { get; set; }
    public string semaine { get; set; } = string.Empty;
    public string mentionIds { get; set; } = string.Empty;
    public string niveauIds { get; set; } = string.Empty;
    public string edtIds { get; set; } = string.Empty;
    public string? pdfPath { get; set; }
}

public class UpdatePublicationDto
{
    public DateOnly? dateDebut { get; set; }
    public DateOnly? dateFin { get; set; }
    public string? semaine { get; set; }
    public string? mentionIds { get; set; }
    public string? niveauIds { get; set; }
    public string? edtIds { get; set; }
    public string? pdfPath { get; set; }
}
