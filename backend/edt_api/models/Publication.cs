using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace edt_api.models;

public class Publication
{
    [Key]
    [Column(TypeName = "varchar(36)")]
    public string idPublication { get; set; } = Guid.NewGuid().ToString();
    public DateOnly dateDebut { get; set; }
    public DateOnly dateFin { get; set; }
    [Column(TypeName = "varchar(15)")]
    public string semaine { get; set; } = string.Empty;
    [Column(TypeName = "varchar(20)")]
    public string status { get; set; } = "Brouillon"; // Brouillon, Publié, Dépublié
    [Column(TypeName = "text")]
    public string mentionIds { get; set; } = string.Empty;
    [Column(TypeName = "text")]
    public string niveauIds { get; set; } = string.Empty;
    [Column(TypeName = "text")]
    public string edtIds { get; set; } = string.Empty;
    [Column(TypeName = "varchar(255)")]
    public string? pdfPath { get; set; }
    public DateTime created_at { get; set; } = DateTime.UtcNow;
    public DateTime? published_at { get; set; }
    public DateTime? updated_at { get; set; }
    public bool IsDeleted { get; set; } = false;
    public DateTime? DeletedAt { get; set; }
}
