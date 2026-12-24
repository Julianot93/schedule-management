using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace edt_api.models;

public class AnnonceLecture
{
    [Key]
    [Column(TypeName = "varchar(36)")]
    public string id { get; set; } = Guid.NewGuid().ToString();

    [Column(TypeName = "varchar(36)")]
    public string IdAnnonce { get; set; } = string.Empty;

    [Column(TypeName = "varchar(36)")]
    public string UtilisateurId { get; set; } = string.Empty;

    public DateTime DateLecture { get; set; } = DateTime.UtcNow;

    public Annonce? Annonce { get; set; }
}
