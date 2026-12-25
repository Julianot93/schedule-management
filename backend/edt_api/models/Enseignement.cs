using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace edt_api.models;

public class Enseignement
{
    public int numero { get; set; }
    public double heureEffectue { get; set; }
    public string ststusEnseignement { get; set; } = string.Empty;
    
    public string matiereId { get; set; } = string.Empty;
    public Matiere matiere { get; set; } = null!;
    
    public string enseignantId { get; set; } = string.Empty;
    public Enseignant enseignant { get; set; } = null!;
}