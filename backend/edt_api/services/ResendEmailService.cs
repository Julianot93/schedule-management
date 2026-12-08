using Resend;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace edt_api.services;

public class ResendEmailService : IEmailService
{
    private readonly IResend _resend;
    private readonly IConfiguration _config;
    private readonly ILogger<ResendEmailService> _logger;

    public ResendEmailService(IResend resend, IConfiguration config, ILogger<ResendEmailService> logger)
    {
        _resend = resend;
        _config = config;
        _logger = logger;
    }

    public async Task SendVerificationCodeAsync(string toEmail, string code)
    {
        var fromEmail = _config["EmailSettings:FromEmail"] ?? _config["Resend:FromEmail"] ?? "onboarding@resend.dev";
        var fromName = _config["EmailSettings:FromName"] ?? _config["Resend:FromName"] ?? "SchedConnect";

        try
        {
            // Resend test sender (onboarding@resend.dev) ne supporte pas le format "Name <email>"
            // On utilise l'email brut pour éviter l'erreur "Invalid from field"
            var message = new EmailMessage
            {
                From = fromEmail,
                To = new EmailAddressList { toEmail },
                Subject = "Votre code de vérification SchedConnect",
                TextBody = $"Bonjour,\n\nVotre code de vérification pour activer votre compte est : {code}\n\nCe code expire dans 10 minutes.\n\nL'équipe SchedConnect",
                HtmlBody = $@"
<!DOCTYPE html>
<html>
<body style='font-family: Arial, sans-serif; line-height: 1.6; color: #333;'>
  <div style='max-width: 600px; margin: 0 auto; padding: 20px;'>
    <div style='background: linear-gradient(135deg, #19256c 0%, #3b82f6 100%); padding: 30px; border-radius: 12px 12px 0 0; text-align: center;'>
      <h1 style='color: #dea400; margin: 0; font-size: 28px;'>SchedConnect</h1>
    </div>
    <div style='background: #f8fafc; padding: 30px; border-radius: 0 0 12px 12px; border: 1px solid #e2e8f0; border-top: none;'>
      <p style='font-size: 16px; margin-bottom: 20px;'>Bonjour,</p>
      <p style='font-size: 16px; margin-bottom: 20px;'>Votre code de vérification pour activer votre compte est :</p>
      <div style='background: #19256c; color: #dea400; font-size: 32px; font-weight: bold; letter-spacing: 8px; text-align: center; padding: 20px; border-radius: 8px; margin: 20px 0; font-family: monospace;'>
        {code}
      </div>
      <p style='font-size: 14px; color: #64748b; margin-top: 20px;'>Ce code expire dans <strong>10 minutes</strong>.</p>
      <hr style='border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;' />
      <p style='font-size: 13px; color: #94a3b8;'>L'équipe SchedConnect</p>
    </div>
  </div>
</body>
</html>"
            };

            await _resend.EmailSendAsync(message);
            _logger.LogInformation("Code de vérification envoyé via Resend à {Email}", toEmail);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Erreur envoi email via Resend vers {Email}", toEmail);
            throw;
        }
    }
}