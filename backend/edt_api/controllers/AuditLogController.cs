using System.Security.Claims;
using edt_api.dtos;
using edt_api.models;
using edt_api.services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace edt_api.controllers;

[ApiController]
[Route("api/audit")]
[Authorize(Policy = "AdminOnly")]
public class AuditLogController : ControllerBase
{
    private readonly IAuditLog _service;

    public AuditLogController(IAuditLog service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResult<AuditLogDto>>> GetAll(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? search = null)
        => Ok(await _service.GetPagedAsync(page, pageSize, search));
}
