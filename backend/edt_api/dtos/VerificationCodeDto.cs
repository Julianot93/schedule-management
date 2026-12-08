namespace edt_api.dtos;

public class SendCodeDto
{
    public string Email { get; set; } = string.Empty;
}

public class VerifyCodeDto
{
    public string Email { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string PasswordConfirmation { get; set; } = string.Empty;
    public bool VerifyOnly { get; set; }
    public string ActivationToken { get; set; } = string.Empty;
}