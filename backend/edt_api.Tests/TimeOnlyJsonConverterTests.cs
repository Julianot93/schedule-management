using System.Text.Json;
using edt_api.config;
using Xunit;

namespace edt_api.Tests;

public class TimeOnlyJsonConverterTests
{
    private static readonly JsonSerializerOptions Options = new() { Converters = { new TimeOnlyJsonConverter() } };

    [Fact]
    public void Read_ShortTimeFormat_ReturnsTimeOnly()
    {
        var value = JsonSerializer.Deserialize<TimeOnly>("\"14:30\"", Options);

        Assert.Equal(new TimeOnly(14, 30), value);
    }

    [Fact]
    public void ReadFullTimeFormat_ReturnsTimeOnly()
    {
        var value = JsonSerializer.Deserialize<TimeOnly>("\"14:30:45\"", Options);

        Assert.Equal(new TimeOnly(14, 30, 45), value);
    }

    [Fact]
    public void Read_InvalidFormat_ThrowsJsonException()
    {
        Assert.Throws<JsonException>(() => JsonSerializer.Deserialize<TimeOnly>("\"25:99\"", Options));
    }

    [Fact]
    public void Write_UsesHourMinuteSecondFormat()
    {
        using var stream = new MemoryStream();
        using (var writer = new Utf8JsonWriter(stream))
        {
            JsonSerializer.Serialize(writer, new TimeOnly(7, 5, 9), Options);
        }

        Assert.Equal("\"07:05:09\"", System.Text.Encoding.UTF8.GetString(stream.ToArray()));
    }
}
