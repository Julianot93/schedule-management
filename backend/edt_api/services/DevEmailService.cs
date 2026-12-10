using Microsoft.Extensions.Logging;

namespace edt_api.services;

public class DevEmailService : IEmailService
{
    private readonly ILogger<DevEmailService> _logger;

    public DevEmailService(ILogger<DevEmailService> logger)
    {
        _logger = logger;
    }

    public async Task SendVerificationCodeAsync(string toEmail, string code)
    {
        _logger.LogWarning("DEV MODE - OTP for {Email}: {Code}", toEmail, code);
        await Task.CompletedTask;
    }
}