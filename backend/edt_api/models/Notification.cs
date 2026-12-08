using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace edt_api.models;

public class Notification
{
    [Key]
    [Column(TypeName = "varchar(36)")]
    public string idNotification { get; set; } = Guid.NewGuid().ToString();

    [Column(TypeName = "varchar(36)")]
    public string? utilisateurId { get; set; }

    [Column(TypeName = "varchar(200)")]
    public string titre { get; set; } = string.Empty;

    [Column(TypeName = "text")]
    public string contenu { get; set; } = string.Empty;

    [Column(TypeName = "varchar(50)")]
    public string type { get; set; } = "Systeme"; // Annonce, EmploiDuTemps, Examen, Administratif, Systeme

    [Column(TypeName = "varchar(500)")]
    public string? lien { get; set; }

    public bool estLu { get; set; } = false;

    public DateTime dateCreation { get; set; } = DateTime.UtcNow;

    public bool IsDeleted { get; set; } = false;
    public DateTime? DeletedAt { get; set; }
}
