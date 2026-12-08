namespace edt_api.dtos;

public record VerifyEmailResultDto(bool Success, string? Message = null, VerifyEmailUserDto? User = null);

public record VerifyEmailUserDto(string Name, string Email);