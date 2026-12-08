using System.Text.Json;
using edt_api.services;
using Microsoft.AspNetCore.Mvc.Filters;

namespace edt_api.filters;

/// <summary>
/// Journalise automatiquement chaque action modifiant l'état du système
/// (POST / PUT / DELETE / PATCH) dans l'audit log.
/// </summary>
public class AuditActionFilter : IAsyncActionFilter
{
    private static readonly HashSet<string> MutatingMethods = new(StringComparer.OrdinalIgnoreCase)
    {
        "POST", "PUT", "DELETE", "PATCH"
    };

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull
    };

    private readonly IAuditLog _audit;

    public AuditActionFilter(IAuditLog audit)
    {
        _audit = audit;
    }

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var http = context.HttpContext;
        var method = http.Request.Method;

        var descriptor = context.ActionDescriptor as Microsoft.AspNetCore.Mvc.Controllers.ControllerActionDescriptor;

        var shouldAudit = MutatingMethods.Contains(method)
            && descriptor is not null
            && descriptor.ControllerName != "AuditLog";

        if (shouldAudit && descriptor is not null)
        {
            var entityType = descriptor.ControllerName;
            var action = descriptor.ActionName;

            var entityId = FirstRouteValue(http, "id", "numEd", "userId", "idSalle")
                ?? descriptor.RouteValues.Values.FirstOrDefault(v => v != null && v != descriptor.ControllerName && v != descriptor.ActionName);

            var newValues = SerializeArguments(context.ActionArguments);

            var userId = http.User.FindFirst("userId")?.Value ?? string.Empty;
            var userName = http.User.FindFirst("email")?.Value
                ?? http.User.Identity?.Name
                ?? string.Empty;
            var userRole = http.User.FindFirst("role")?.Value
                ?? http.User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value
                ?? string.Empty;
            var ip = http.Connection.RemoteIpAddress?.ToString();

            try
            {
                await _audit.LogAsync(userId, userName, userRole, action, entityType, entityId, null, newValues, ip);
            }
            catch
            {
                // L'audit ne doit jamais bloquer l'action métier.
            }
        }

        await next();
    }

    private static string? FirstRouteValue(HttpContext http, params string[] keys)
    {
        foreach (var key in keys)
        {
            if (http.Request.RouteValues.TryGetValue(key, out var value) && value != null)
                return value.ToString();
        }
        return null;
    }

    private static string? SerializeArguments(IDictionary<string, object?> arguments)
    {
        var payload = arguments
            .Where(kv => kv.Value != null)
            .ToDictionary(kv => kv.Key, kv => kv.Value);

        if (payload.Count == 0) return null;

        try
        {
            return JsonSerializer.Serialize(payload, JsonOptions);
        }
        catch
        {
            return null;
        }
    }
}