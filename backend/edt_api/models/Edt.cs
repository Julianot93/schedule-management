using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace edt_api.models;

public class Edt
{
    [Key]
    [Column(TypeName = "varchar(36)")]
    public string numEd {get; set;} = Guid.NewGuid().ToString();
    public DateOnly jour {get; set;}
    public TimeOnly hDeb{get; set;}
    public TimeOnly hFin{get; set;}
    [Column(TypeName = "varchar(30)")]
    public string type { get; set; } = string.Empty;
    [Column(TypeName = "varchar(20)")]
    public string disponibilite {get; set;} = string.Empty;
    [Column(TypeName = "varchar(15)")]
    public string semaine {get; set;} = string.Empty;
    public DateTime created_at { get; set; }
    
    public string responsableId { get; set; } = string.Empty;
    public Responsable responsable { get; set; } = null!;
    
    public int salleId {get; set;}
    public Salle salle { get; set; } = null!;
    
    public string enseignantId {get; set;} = string.Empty;
    public Enseignant enseignant { get; set; } = null!;
    
    public string matiereId {get; set;} = string.Empty;
    public Matiere matiere { get; set; } = null!;
    
    public int mentionId {get; set;}
    public Mention mention { get; set; } = null!;
    
    public int niveauId {get; set;}
    public Niveau niveau { get; set; } = null!;
    
    public int anneeId {get; set;}
    public AnneeScolaire anneeScolaire { get; set; } = null!;
    public bool IsDeleted { get; set; } = false;
    public DateTime? DeletedAt { get; set; }
}