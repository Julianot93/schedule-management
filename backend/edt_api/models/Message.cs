using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace edt_api.models;

public class Message
{
    [Key]
    [Column(TypeName = "varchar(36)")]
    public string idMes {get;set;} = Guid.NewGuid().ToString();
    public DateTime dateMes {get;set;}
    public string texte {get;set;}
    [Column(TypeName = "varchar(20)")]
    public string statusMes {get;set;}
    
    [Column(TypeName = "varchar(20)")]
    public string type { get; set; } = "general"; // "general", "cancellation"
    
    [Column(TypeName = "varchar(36)")]
    public string? edtId { get; set; }
    public Edt? edt { get; set; }
    
    [Column(TypeName = "varchar(500)")]
    public string? reason { get; set; }
    
    public DateTime? cancellationDate { get; set; }

    public string enseignantId { get; set; }
    public Enseignant enseignant {get;set;}
    
    public string responsableId { get; set; }
    public Responsable responsable {get;set;}
    public bool IsDeleted { get; set; } = false;
    public DateTime? DeletedAt { get; set; }
}