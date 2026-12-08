using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using edt_api.dtos;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace edt_api.services;

public class AccessSessionService
{
    private readonly string _secretKey;
    private readonly string _issuer;
    private readonly string _audience;
    private readonly int _ttlMinutes;

    public AccessSessionService(IConfiguration config)
    {
        var section = config.GetSection("AccessCode:Session");
        _secretKey = section["Secret"] ?? throw new InvalidOperationException("AccessCode:Session:Secret is required");
        _issuer = section["Issuer"] ?? "SCHEDCONNECT_ACCESS";
        _audience = section["Audience"] ?? "SCHEDCONNECT_ACCESS";
        _ttlMinutes = int.Parse(section["TtlMinutes"] ?? "480");
    }

    public string GenerateToken(int mentionId, int niveauId)
    {
        var now = DateTime.UtcNow;
        var expiresAt = now.AddMinutes(_ttlMinutes);
        var sessionId = Guid.NewGuid().ToString();

        var claims = new[]
        {
            new Claim("sub", sessionId),
            new Claim("mentionId", mentionId.ToString()),
            new Claim("niveauId", niveauId.ToString()),
            new Claim("iat", new DateTimeOffset(now).ToUnixTimeSeconds().ToString()),
            new Claim("exp", new DateTimeOffset(expiresAt).ToUnixTimeSeconds().ToString()),
            new Claim(JwtRegisteredClaimNames.Jti, sessionId)
        };

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_secretKey));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _issuer,
            audience: _audience,
            claims: claims,
            notBefore: now,
            expires: expiresAt,
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    public ClaimsPrincipal? ValidateToken(string token)
    {
        try
        {
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_secretKey));
            var handler = new JwtSecurityTokenHandler();

            var principal = handler.ValidateToken(token, new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                ValidIssuer = _issuer,
                ValidAudience = _audience,
                IssuerSigningKey = key,
                ClockSkew = TimeSpan.FromMinutes(1)
            }, out _);

            return principal;
        }
        catch
        {
            return null;
        }
    }

    public int? GetMentionId(ClaimsPrincipal principal)
    {
        var val = principal.FindFirst("mentionId")?.Value;
        return val != null ? int.Parse(val) : null;
    }

    public int? GetNiveauId(ClaimsPrincipal principal)
    {
        var val = principal.FindFirst("niveauId")?.Value;
        return val != null ? int.Parse(val) : null;
    }

    public string? GetSessionId(ClaimsPrincipal principal)
    {
        return principal.FindFirst("sub")?.Value ?? principal.FindFirst(JwtRegisteredClaimNames.Jti)?.Value;
    }

    public static string GenerateRandomCode()
    {
        const string chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        using var rng = RandomNumberGenerator.Create();
        var sb = new StringBuilder("IFT-");
        for (int i = 0; i < 4; i++)
        {
            var index = GetRandomNumber(rng, chars.Length);
            sb.Append(chars[index]);
        }
        sb.Append('-');
        for (int i = 0; i < 4; i++)
        {
            var index = GetRandomNumber(rng, chars.Length);
            sb.Append(chars[index]);
        }
        return sb.ToString();
    }

    private static int GetRandomNumber(RandomNumberGenerator rng, int max)
    {
        var bytes = new byte[4];
        rng.GetBytes(bytes);
        var val = BitConverter.ToUInt32(bytes, 0);
        return (int)(val % (uint)max);
    }

    public (string hash, string salt) HashCode(string code)
    {
        var saltBytes = RandomNumberGenerator.GetBytes(16);
        var salt = Convert.ToHexString(saltBytes).ToLowerInvariant();
        using var derive = new System.Security.Cryptography.Rfc2898DeriveBytes(
            code,
            saltBytes,
            100000,
            System.Security.Cryptography.HashAlgorithmName.SHA256);
        var hashBytes = derive.GetBytes(32);
        var hash = Convert.ToHexString(hashBytes).ToLowerInvariant();
        return (hash, salt);
    }

    public bool VerifyCode(string code, string storedHash, string storedSalt)
    {
        try
        {
            var saltBytes = Convert.FromHexString(storedSalt);
            using var derive = new System.Security.Cryptography.Rfc2898DeriveBytes(
                code,
                saltBytes,
                100000,
                System.Security.Cryptography.HashAlgorithmName.SHA256);
            var hashBytes = derive.GetBytes(32);
            var hash = Convert.ToHexString(hashBytes).ToLowerInvariant();
            return CryptographicOperations.FixedTimeEquals(
                System.Text.Encoding.UTF8.GetBytes(hash),
                System.Text.Encoding.UTF8.GetBytes(storedHash));
        }
        catch
        {
            return false;
        }
    }
}
