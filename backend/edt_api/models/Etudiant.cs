using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace edt_api.models;

public class Etudiant : Utilisateur
{
    [Column(TypeName = "varchar(20)")]
    public string codeAcces { get; set; } = string.Empty;

    public int? mentionId { get; set; }
    public Mention? mention { get; set; }

    public int? niveauId { get; set; }
    public Niveau? niveau { get; set; }

    public ICollection<PushSubscription> pushSubscriptions { get; set; } = new List<PushSubscription>();
}
