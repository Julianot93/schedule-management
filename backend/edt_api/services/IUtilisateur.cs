using edt_api.dtos;
using edt_api.models;

namespace edt_api.services;

public interface IUtilisateur
{
    Task<IEnumerable<ResponsableDto>> getAllAsync();
    Task<IEnumerable<UserDto>> getAllUserAsync();
    Task<IEnumerable<EnseignantDto>> getAllTeacherAsync();
    Task<IEnumerable<EnseignantActiviteDto>> getSpecificTeacher();
    Task<IEnumerable<EnseignantInfoDto>> getInfoTeacherAsync(string id);
    Utilisateur? GetUtilisateurById(string id);
    Task<IEnumerable<UserDto>> getByIdAsync(string id, string role);
    Task<AuthDto?> getUserConnected(LoginDto dto);
    Task<ResponsableDto> createAsync(CreateResponsableDto dto);
    Task<bool> createUserAsync(CreateUserDto dto);
    Task<EnseignantDto> addAsync(CreateEnseignantDto dto);
    Task<bool> importEnseignant(List<CreateEnseignantDto> enseignants);
    Task<EnseignantDto?> registerAsync(RegisterEnseignantDto dto);
    Task<bool> checkEmailResponsable(string email);
    Task<VerifyEmailResultDto> verifyEmailForActivationAsync(string email);
    Task<bool> resetPasswordAsync(string email, string password);
    Task<bool> sendVerificationCodeAsync(string email);
    Task<bool> verifyCodeAndActivateAsync(string email, string code, string password, string activationToken);
    Task<bool> verifyCodeOnlyAsync(string email, string code);
    Task<bool> updateAsync(string id, UpdateResponsableDto dto);
    Task<bool> updateTeacherAsync(string id, UpdateEnseignantDto dto);
    Task<bool> deleteAsync(string id);
    Task<bool> deleteTeacherAsync(string id);
    Task<bool> setStatusAsync(string id, bool active);
    Task<bool> restoreAsync(string id);
    Task<bool> restoreTeacherAsync(string id);
    Task<bool> permanentDeleteAsync(string id);
    Task<bool> permanentDeleteTeacherAsync(string id);
    Task<IEnumerable<ResponsableDto>> getDeletedResponsablesAsync();
    Task<IEnumerable<EnseignantDto>> getDeletedTeachersAsync();
    
    // Teacher self-activation methods
    Task<TeacherIdentityCheckResultDto> CheckTeacherIdentityAsync(string matricule, string email);
    Task<SendOtpResultDto> SendTeacherOtpAsync(string matricule, string email);
    Task<VerifyOtpResultDto> VerifyTeacherOtpAsync(string matricule, string code);
    Task<ActivateTeacherResultDto> ActivateTeacherAsync(string matricule, string code, string password);
}