namespace edt_api.dtos;

public class NotificationDto
{
    public string idNotification { get; set; } = string.Empty;
    public string? utilisateurId { get; set; }
    public string titre { get; set; } = string.Empty;
    public string contenu { get; set; } = string.Empty;
    public string type { get; set; } = string.Empty;
    public string? lien { get; set; }
    public bool estLu { get; set; }
    public DateTime dateCreation { get; set; }
}

public class CreateNotificationDto
{
    public string? utilisateurId { get; set; }
    public string titre { get; set; } = string.Empty;
    public string contenu { get; set; } = string.Empty;
    public string type { get; set; } = "Systeme";
    public string? lien { get; set; }
}

public class NotificationUpdateReadDto
{
    public string idNotification { get; set; } = string.Empty;
}

public class PushSubscriptionDto
{
    public string id { get; set; } = string.Empty;
    public string? utilisateurId { get; set; }
    public string? codeAcces { get; set; }
    public int? mentionId { get; set; }
    public int? niveauId { get; set; }
    public string endpoint { get; set; } = string.Empty;
    public string p256dh { get; set; } = string.Empty;
    public string auth { get; set; } = string.Empty;
    public string? userAgent { get; set; }
    public DateTime dateCreation { get; set; }
}

public class SubscribePushDto
{
    public string endpoint { get; set; } = string.Empty;
    public string p256dh { get; set; } = string.Empty;
    public string auth { get; set; } = string.Empty;
    public string? userAgent { get; set; }
    public string? codeAcces { get; set; }
    public int? mentionId { get; set; }
    public int? niveauId { get; set; }
}

public class EtudiantAccessDto
{
    public string codeAcces { get; set; } = string.Empty;
    public int? mentionId { get; set; }
    public int? niveauId { get; set; }
}

public class ValiderCodeDto
{
    public string codeAcces { get; set; } = string.Empty;
}

public class CodeAccesValideDto
{
    public bool estValide { get; set; }
    public string? codeAcces { get; set; }
    public int? mentionId { get; set; }
    public int? niveauId { get; set; }
    public string? mentionNom { get; set; }
    public string? niveauIntitule { get; set; }
    public string? message { get; set; }
}

public class VapidPublicKeyDto
{
    public string publicKey { get; set; } = string.Empty;
}
