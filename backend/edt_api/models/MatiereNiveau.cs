namespace edt_api.models;

public class MatiereNiveau
{
    public string matiereId { get; set; } = string.Empty;
    public Matiere matiere { get; set; } = null!;

    public int niveauId { get; set; }
    public Niveau niveau { get; set; } = null!;
}