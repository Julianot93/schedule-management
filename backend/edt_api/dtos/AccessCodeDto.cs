namespace edt_api.dtos;

public class AccessCodeCreateDto
{
    public int mentionId { get; set; }
    public int niveauId { get; set; }
    public DateTime? dateExpiration { get; set; }
}

public class AccessCodeListDto
{
    public string id { get; set; } = string.Empty;
    public int mentionId { get; set; }
    public string? mentionNom { get; set; }
    public int niveauId { get; set; }
    public string? niveauIntitule { get; set; }
    public bool estActive { get; set; }
    public DateTime? dateExpiration { get; set; }
    public DateTime dateCreation { get; set; }
    public DateTime? dateDesactivation { get; set; }
    public DateTime? dateRenouvellement { get; set; }
}

public class AccessCodeDetailDto
{
    public string id { get; set; } = string.Empty;
    public int mentionId { get; set; }
    public string? mentionNom { get; set; }
    public int niveauId { get; set; }
    public string? niveauIntitule { get; set; }
    public bool estActive { get; set; }
    public DateTime? dateExpiration { get; set; }
    public DateTime dateCreation { get; set; }
    public DateTime? dateDesactivation { get; set; }
    public DateTime? dateRenouvellement { get; set; }
    public string? codeAffichage { get; set; } // Uniquement à la création, jamais après
}

public class AccessCodeValidateRequest
{
    public int mentionId { get; set; }
    public int niveauId { get; set; }
    public string accessCode { get; set; } = string.Empty;
}

public class AccessCodeValidateResponse
{
    public bool estValide { get; set; }
    public string? token { get; set; }
    public int? mentionId { get; set; }
    public int? niveauId { get; set; }
    public string? mentionNom { get; set; }
    public string? niveauIntitule { get; set; }
    public DateTime? expiration { get; set; }
    public string? message { get; set; }
}

public class AccessCodeRenewRequest
{
    public DateTime? dateExpiration { get; set; }
}

public class AccessSessionVerifyResponse
{
    public bool estValide { get; set; }
    public int? mentionId { get; set; }
    public int? niveauId { get; set; }
    public string? mentionNom { get; set; }
    public string? niveauIntitule { get; set; }
    public string? message { get; set; }
}

public class StudentScheduleDto
{
    public string numEd { get; set; } = string.Empty;
    public DateOnly jour { get; set; }
    public TimeOnly hDeb { get; set; }
    public TimeOnly hFin { get; set; }
    public string type { get; set; } = string.Empty;
    public string semaine { get; set; } = string.Empty;
    public string disponibilite { get; set; } = string.Empty;
    public int mentionId { get; set; }
    public string mentionNom { get; set; } = string.Empty;
    public int niveauId { get; set; }
    public string niveauIntitule { get; set; } = string.Empty;
    public string matiereId { get; set; } = string.Empty;
    public string nomMatiere { get; set; } = string.Empty;
    public string enseignantId { get; set; } = string.Empty;
    public string enseignantNom { get; set; } = string.Empty;
    public int salleId { get; set; }
    public string nomSalle { get; set; } = string.Empty;
}
