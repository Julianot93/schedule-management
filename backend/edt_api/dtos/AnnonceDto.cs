namespace edt_api.dtos;

public class AnnonceDto
{
    public string idAnnonce { get; set; } = string.Empty;
    public string idPublication { get; set; } = string.Empty;

    public string titre { get; set; } = string.Empty;
    public string title { get; set; } = string.Empty;

    public string resume { get; set; } = string.Empty;
    public string summary { get; set; } = string.Empty;

    public string contenu { get; set; } = string.Empty;
    public string content { get; set; } = string.Empty;
    public string description { get; set; } = string.Empty;

    public string categorie { get; set; } = string.Empty;
    public string category { get; set; } = string.Empty;
    public string type { get; set; } = string.Empty;

    public string priorite { get; set; } = "normal";
    public string priority { get; set; } = "normal";
    public bool estPrioritaire { get; set; }

    public bool epinglee { get; set; }
    public bool pinned { get; set; }

    public string mentionIds { get; set; } = string.Empty;
    public List<string> mentions { get; set; } = new();
    public string niveauIds { get; set; } = string.Empty;
    public List<string> niveaux { get; set; } = new();

    public DateTime? dateExpiration { get; set; }
    public DateTime? expiresAt { get; set; }

    public string? pdfPath { get; set; }
    public string edtIds { get; set; } = string.Empty;

    public string status { get; set; } = string.Empty;
    public string auteur { get; set; } = "Administration";

    public DateTime? datePublication { get; set; }
    public DateTime? published_at { get; set; }

    public int vues { get; set; }
    public int viewsCount { get; set; }
    public int lectures { get; set; }

    public bool estLu { get; set; }

    public DateTime created_at { get; set; }
    public DateTime createdAt { get; set; }
    public DateTime? updated_at { get; set; }
}

public class CreateAnnonceDto
{
    public string? titre { get; set; }
    public string? title { get; set; }

    public string? resume { get; set; }
    public string? summary { get; set; }

    public string? contenu { get; set; }
    public string? content { get; set; }

    public string? categorie { get; set; }
    public string? category { get; set; }

    public string? priorite { get; set; }
    public string? priority { get; set; }

    public bool? epinglee { get; set; }
    public bool? pinned { get; set; }

    public string? mentionIds { get; set; }
    public List<string>? mentions { get; set; }

    public string? niveauIds { get; set; }
    public List<string>? niveaux { get; set; }

    public DateTime? dateExpiration { get; set; }
    public DateTime? expiresAt { get; set; }

    public string? pdfPath { get; set; }
    public string? edtIds { get; set; }
}

public class UpdateAnnonceDto
{
    public string? titre { get; set; }
    public string? title { get; set; }

    public string? resume { get; set; }
    public string? summary { get; set; }

    public string? contenu { get; set; }
    public string? content { get; set; }

    public string? categorie { get; set; }
    public string? category { get; set; }

    public string? priorite { get; set; }
    public string? priority { get; set; }

    public bool? epinglee { get; set; }
    public bool? pinned { get; set; }

    public string? mentionIds { get; set; }
    public List<string>? mentions { get; set; }

    public string? niveauIds { get; set; }
    public List<string>? niveaux { get; set; }

    public DateTime? dateExpiration { get; set; }
    public DateTime? expiresAt { get; set; }

    public string? pdfPath { get; set; }
    public string? edtIds { get; set; }
}

public class AnnoncePublishedResultDto
{
    public IReadOnlyList<AnnonceDto> Data { get; set; } = Array.Empty<AnnonceDto>();
    public int Page { get; set; }
    public int Limit { get; set; }
    public int TotalCount { get; set; }
    public int TotalPages { get; set; }
}
