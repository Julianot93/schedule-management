namespace edt_api.config;

public class AccessCodeOptions
{
    public SessionOptions Session { get; set; } = new();

    public class SessionOptions
    {
        public string Secret { get; set; } = string.Empty;
        public string Issuer { get; set; } = "SCHEDCONNECT_ACCESS";
        public string Audience { get; set; } = "SCHEDCONNECT_ACCESS";
        public string TtlMinutes { get; set; } = "480";
    }
}
