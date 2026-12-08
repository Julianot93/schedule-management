namespace edt_api.services;

public interface IEmailService
{
    Task SendVerificationCodeAsync(string toEmail, string code);
}