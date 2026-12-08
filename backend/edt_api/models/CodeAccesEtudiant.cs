using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace edt_api.models;

public class CodeAccesEtudiant
{
    [Key]
    [Column(TypeName = "varchar(36)")]
    public string id { get; set; } = Guid.NewGuid().ToString();

    [Column(TypeName = "varchar(255)")]
    public string codeHash { get; set; } = string.Empty;

    [Column(TypeName = "varchar(64)")]
    public string codeSalt { get; set; } = string.Empty;

    public int mentionId { get; set; }
    public Mention? mention { get; set; }

    public int niveauId { get; set; }
    public Niveau? niveau { get; set; }

    public bool estActive { get; set; } = true;

    public DateTime? dateExpiration { get; set; }

    public DateTime dateCreation { get; set; } = DateTime.UtcNow;

    public DateTime? dateDesactivation { get; set; }

    public DateTime? dateRenouvellement { get; set; }

    [Column(TypeName = "varchar(255)")]
    public string? codePrecedentHash { get; set; }

    public int tentativesEchec { get; set; } = 0;

    public DateTime? dateBlocage { get; set; }
}
