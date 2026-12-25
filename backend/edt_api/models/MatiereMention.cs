namespace edt_api.models;

public class MatiereMention
{
    public string matiereId { get; set; } = string.Empty;
    public Matiere matiere { get; set; } = null!;
    
    public int mentionId { get; set; }
    public Mention mention { get; set; } = null!;
}