using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace edt_api.models;

public class PushSubscription
{
    [Key]
    [Column(TypeName = "varchar(36)")]
    public string id { get; set; } = Guid.NewGuid().ToString();

    [Column(TypeName = "varchar(36)")]
    public string? utilisateurId { get; set; }

    [Column(TypeName = "varchar(50)")]
    public string? codeAcces { get; set; }

    public int? mentionId { get; set; }
    public Mention? mention { get; set; }

    public int? niveauId { get; set; }
    public Niveau? niveau { get; set; }

    [Column(TypeName = "text")]
    public string endpoint { get; set; } = string.Empty;

    [Column(TypeName = "text")]
    public string p256dh { get; set; } = string.Empty;

    [Column(TypeName = "text")]
    public string auth { get; set; } = string.Empty;

    [Column(TypeName = "varchar(200)")]
    public string? userAgent { get; set; }

    public DateTime dateCreation { get; set; } = DateTime.UtcNow;
}
