using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace edt_api.models;

public class Annonce
{
    [Key]
    [Column(TypeName = "varchar(36)")]
    public string idAnnonce { get; set; } = Guid.NewGuid().ToString();

    [Column(TypeName = "varchar(255)")]
    public string titre { get; set; } = string.Empty;

    [Column(TypeName = "varchar(500)")]
    public string resume { get; set; } = string.Empty;

    [Column(TypeName = "text")]
    public string contenu { get; set; } = string.Empty;

    [Column(TypeName = "varchar(50)")]
    public string categorie { get; set; } = "Scolarité";

    [Column(TypeName = "varchar(20)")]
    public string priorite { get; set; } = "normal"; // normal, important, urgent

    public bool epinglee { get; set; } = false;

    [Column(TypeName = "text")]
    public string mentionIds { get; set; } = string.Empty;

    [Column(TypeName = "text")]
    public string niveauIds { get; set; } = string.Empty;

    public DateTime? dateExpiration { get; set; }

    [Column(TypeName = "varchar(255)")]
    public string? pdfPath { get; set; }

    [Column(TypeName = "text")]
    public string edtIds { get; set; } = string.Empty;

    [Column(TypeName = "varchar(20)")]
    public string status { get; set; } = "Brouillon"; // Brouillon, Publié, Dépublié, Archivé

    [Column(TypeName = "varchar(100)")]
    public string auteur { get; set; } = "Administration";

    public DateTime? datePublication { get; set; }
    public int vues { get; set; } = 0;
    public DateTime created_at { get; set; } = DateTime.UtcNow;
    public DateTime? updated_at { get; set; }
    public bool IsDeleted { get; set; } = false;
    public DateTime? DeletedAt { get; set; }
}
