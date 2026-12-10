namespace edt_api.dtos;

public record TeacherIdentityCheckDto(string Matricule, string Email);
public record TeacherVerifyOtpDto(string Matricule, string Code);
public record TeacherActivateDto(string Matricule, string Code, string Password, string PasswordConfirmation, string Client);