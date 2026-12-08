using System.Net;
using System.Net.Mail;
using Microsoft.Extensions.Configuration;

namespace edt_api.services;

public class EmailService : IEmailService
{
    private readonly IConfiguration _config;
    private readonly ILogger<EmailService> _logger;

    public EmailService(IConfiguration config, ILogger<EmailService> logger)
    {
        _config = config;
        _logger = logger;
    }

    public async Task SendVerificationCodeAsync(string toEmail, string code)
    {
        var host = _config["EmailSettings:Host"];
        var portStr = _config["EmailSettings:Port"];
        var username = _config["EmailSettings:Username"];
        var password = _config["EmailSettings:Password"];
        var fromEmail = _config["EmailSettings:FromEmail"];
        var fromName = _config["EmailSettings:FromName"] ?? "SchedConnect";
        var enableSsl = bool.TryParse(_config["EmailSettings:EnableSsl"], out var ssl) && ssl;

        if (string.IsNullOrWhiteSpace(host) || string.IsNullOrWhiteSpace(fromEmail))
        {
            // Mode développement : pas de SMTP configuré -> on journalise le code.
            _logger.LogWarning("SMTP non configuré. Code de vérification pour {Email} : {Code}", toEmail, code);
            return;
        }

        if (!int.TryParse(portStr, out var port)) port = 587;

        using var message = new MailMessage
        {
            From = new MailAddress(fromEmail, fromName),
            Subject = "Votre code de vérification SchedConnect",
            Body = $"Bonjour,\n\nVotre code de vérification pour activer votre compte est : {code}\n\nCe code expire dans 10 minutes.\n\nL'équipe SchedConnect",
            IsBodyHtml = false
        };
        message.To.Add(new MailAddress(toEmail));

        using var client = new SmtpClient(host, port)
        {
            EnableSsl = enableSsl,
            DeliveryMethod = SmtpDeliveryMethod.Network
        };

        if (!string.IsNullOrWhiteSpace(username))
            client.Credentials = new NetworkCredential(username, password);

        await client.SendMailAsync(message);
    }
}