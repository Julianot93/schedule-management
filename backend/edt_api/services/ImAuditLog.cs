using edt_api.config;
using edt_api.dtos;
using edt_api.models;
using Microsoft.EntityFrameworkCore;
using AutoMapper;

namespace edt_api.services;

public class ImAuditLog : IAuditLog
{
    private readonly AppDbContext _db;
    private readonly IMapper _mapper;

    public ImAuditLog(AppDbContext db, IMapper mapper)
    {
        _db = db;
        _mapper = mapper;
    }

    public async Task<IEnumerable<AuditLogDto>> GetAllAsync()
    {
        var logs = await _db.AuditLogs
            .OrderByDescending(l => l.createdAt)
            .ToListAsync();
        return _mapper.Map<IEnumerable<AuditLogDto>>(logs);
    }

    public async Task<PagedResult<AuditLogDto>> GetPagedAsync(int page, int pageSize, string? search = null)
    {
        page = page < 1 ? 1 : page;
        pageSize = pageSize < 1 ? 20 : pageSize;

        var query = _db.AuditLogs.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(l =>
                (l.userName != null && l.userName.ToLower().Contains(term)) ||
                (l.action != null && l.action.ToLower().Contains(term)) ||
                (l.entityType != null && l.entityType.ToLower().Contains(term)));
        }

        query = query.OrderByDescending(l => l.createdAt);

        var total = await query.CountAsync();
        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return new PagedResult<AuditLogDto>
        {
            Items = _mapper.Map<IReadOnlyList<AuditLogDto>>(items),
            Page = page,
            PageSize = pageSize,
            TotalItems = total
        };
    }

    public async Task LogAsync(string userId, string userName, string userRole, string action, string entityType, string? entityId = null, string? oldValues = null, string? newValues = null, string? ipAddress = null)
    {
        var log = new AuditLog
        {
            userId = userId,
            userName = userName,
            userRole = userRole,
            action = action,
            entityType = entityType,
            entityId = entityId,
            oldValues = oldValues,
            newValues = newValues,
            ipAddress = ipAddress,
            createdAt = DateTime.UtcNow
        };

        _db.AuditLogs.Add(log);
        await _db.SaveChangesAsync();
    }
}
