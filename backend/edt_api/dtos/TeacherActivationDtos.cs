namespace edt_api.dtos;

public record TeacherIdentityCheckResultDto(
    bool Success, 
    string? Message = null, 
    TeacherIdentityInfoDto? Teacher = null
);

public record TeacherIdentityInfoDto(
    string Id,
    string Matricule,
    string Nom,
    string Prenom,
    string Email,
    string Grade,
    bool HasActivatedAccount,
    string ActivationStatus
);

public record SendOtpResultDto(
    bool Success,
    string? Message = null,
    string? Matricule = null
);

public record VerifyOtpResultDto(
    bool Success,
    string? Message = null,
    string? Matricule = null
);

public record ActivateTeacherResultDto(
    bool Success,
    string? Message = null,
    AuthDto? Auth = null
);