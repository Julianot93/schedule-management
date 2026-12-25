namespace edt_api.dtos;

public record DispoDto(string? idDispo, DateOnly dateDispo, TimeOnly hDeb, TimeOnly hFin, string nomEns, string prenomEns, string grade);
public record CreateDispoDto(DateOnly dateDispo, TimeOnly hDeb, TimeOnly hFin, string codeEns, string semaine);
public record UpdateDispoDto(DateOnly dateDispo, TimeOnly hDeb, TimeOnly hFin, string codeEns, string semaine);

// Espace enseignant : l'enseignant connecté est déterminé par le JWT,
// `codeEns` n'est donc ni attendu ni accepté.
public record TeacherDispoDto(string idDispo, DateOnly dateDispo, TimeOnly hDeb, TimeOnly hFin, string semaine);
public record TeacherCreateDispoDto(DateOnly dateDispo, TimeOnly hDeb, TimeOnly hFin, string? semaine);
