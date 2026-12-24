using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace edt_api.config;

/// <summary>
/// Accepte les heures au format court « HH:mm » envoyé par les formulaires
/// HTML (&lt;input type="time"&gt;) en plus du format complet « HH:mm:ss »
/// attendu par le convertisseur System.Text.Json par défaut.
/// </summary>
public class TimeOnlyJsonConverter : JsonConverter<TimeOnly>
{
    private static readonly string[] Formats = { "H:mm", "HH:mm", "HH:mm:ss", "HH:mm:ss.FFFFFFF" };

    public override TimeOnly Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        var raw = reader.GetString();
        if (raw != null && TimeOnly.TryParseExact(raw, Formats, CultureInfo.InvariantCulture, DateTimeStyles.None, out var value))
            return value;
        throw new JsonException($"Format d'heure invalide : '{raw}'. Formats acceptés : HH:mm ou HH:mm:ss.");
    }

    public override void Write(Utf8JsonWriter writer, TimeOnly value, JsonSerializerOptions options)
        => writer.WriteStringValue(value.ToString("HH:mm:ss", CultureInfo.InvariantCulture));
}
