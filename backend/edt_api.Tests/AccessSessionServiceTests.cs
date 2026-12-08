using edt_api.services;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace edt_api.Tests;

public class AccessSessionServiceTests
{
    private static IConfiguration BuildConfig(string secret = "test-secret-key-minimum-32-characters-long")
    {
        var dict = new Dictionary<string, string?>
        {
            ["AccessCode:Session:Secret"] = secret,
            ["AccessCode:Session:Issuer"] = "SCHEDCONNECT_ACCESS",
            ["AccessCode:Session:Audience"] = "SCHEDCONNECT_ACCESS",
            ["AccessCode:Session:TtlMinutes"] = "480",
        };
        return new ConfigurationBuilder().AddInMemoryCollection(dict).Build();
    }

    [Fact]
    public void GenerateRandomCode_ReturnsExpectedFormat()
    {
        var code = AccessSessionService.GenerateRandomCode();

        Assert.Matches(@"^IFT-[A-Z2-9]{4}-[A-Z2-9]{4}$", code);
        var body = code[4..]; // exclure le préfixe "IFT-"
        Assert.DoesNotContain('0', body);
        Assert.DoesNotContain('O', body);
        Assert.DoesNotContain('1', body);
        Assert.DoesNotContain('I', body);
    }

    [Fact]
    public void GenerateRandomCode_ProducesUniqueCodes()
    {
        var codes = new HashSet<string>();
        for (int i = 0; i < 1000; i++)
        {
            codes.Add(AccessSessionService.GenerateRandomCode());
        }
        Assert.Equal(1000, codes.Count);
    }

    [Fact]
    public void HashCode_And_VerifyCode_MatchingCode_ReturnsTrue()
    {
        var service = new AccessSessionService(BuildConfig());
        const string code = "IFT-ABCD-EFGH";
        var (hash, salt) = service.HashCode(code);

        Assert.False(string.IsNullOrWhiteSpace(hash));
        Assert.False(string.IsNullOrWhiteSpace(salt));
        Assert.True(service.VerifyCode(code, hash, salt));
    }

    [Fact]
    public void VerifyCode_WrongCode_ReturnsFalse()
    {
        var service = new AccessSessionService(BuildConfig());
        var (hash, salt) = service.HashCode("IFT-ABCD-EFGH");

        Assert.False(service.VerifyCode("IFT-WXYZ-1234", hash, salt));
    }

    [Fact]
    public void VerifyCode_WrongSalt_ReturnsFalse()
    {
        var service = new AccessSessionService(BuildConfig());
        var (hash, salt) = service.HashCode("IFT-ABCD-EFGH");
        var (_, otherSalt) = service.HashCode("IFT-ABCD-EFGH");

        Assert.False(service.VerifyCode("IFT-ABCD-EFGH", hash, otherSalt));
    }

    [Fact]
    public void HashCode_SameCodeProducesDifferentHashesDueToSalt()
    {
        var service = new AccessSessionService(BuildConfig());
        var (hash1, salt1) = service.HashCode("IFT-ABCD-EFGH");
        var (hash2, salt2) = service.HashCode("IFT-ABCD-EFGH");

        Assert.NotEqual(salt1, salt2);
        Assert.NotEqual(hash1, hash2);
        Assert.True(service.VerifyCode("IFT-ABCD-EFGH", hash1, salt1));
        Assert.True(service.VerifyCode("IFT-ABCD-EFGH", hash2, salt2));
    }

    [Fact]
    public void GenerateToken_ContainsExpectedClaims()
    {
        var service = new AccessSessionService(BuildConfig());
        var token = service.GenerateToken(1, 3);

        var principal = service.ValidateToken(token);
        Assert.NotNull(principal);
        Assert.Equal("1", principal!.FindFirst("mentionId")?.Value);
        Assert.Equal("3", principal!.FindFirst("niveauId")?.Value);
    }

    [Fact]
    public void ValidateToken_ExpiredOrTampered_ReturnsNull()
    {
        var service = new AccessSessionService(BuildConfig());
        var goodToken = service.GenerateToken(1, 1);
        var tampered = goodToken + "X";
        Assert.Null(service.ValidateToken(tampered));
    }

    [Fact]
    public void GetMentionIdAndNiveauId_ReturnParsedValues()
    {
        var service = new AccessSessionService(BuildConfig());
        var token = service.GenerateToken(42, 7);
        var principal = service.ValidateToken(token);

        Assert.Equal(42, service.GetMentionId(principal!));
        Assert.Equal(7, service.GetNiveauId(principal!));
    }

    [Fact]
    public void ValidateToken_WrongSecret_ReturnsNull()
    {
        var serviceA = new AccessSessionService(BuildConfig("secret-key-one-minimum-thirty-two-chars"));
        var serviceB = new AccessSessionService(BuildConfig("secret-key-two-minimum-thirty-two-chars"));
        var token = serviceA.GenerateToken(1, 1);
        Assert.Null(serviceB.ValidateToken(token));
    }
}
