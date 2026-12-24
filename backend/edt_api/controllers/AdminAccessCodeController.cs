using edt_api.dtos;
using edt_api.services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace edt_api.controllers;

[ApiController]
[Route("api/admin/access-codes")]
[Authorize(Policy = "ResponsableOrAdmin")]
public class AdminAccessCodeController : ControllerBase
{
    private readonly IAccessCodeService _service;

    public AdminAccessCodeController(IAccessCodeService service)
    {
        _service = service;
    }

    [HttpPost]
    public async Task<ActionResult<AccessCodeDetailDto>> GenererCode([FromBody] AccessCodeCreateDto dto)
    {
        try
        {
            var (detail, codePlain) = await _service.GenererCodeAsync(dto);
            detail.codeAffichage = codePlain;
            return CreatedAtAction(nameof(ObtenirCode), new { id = detail.id }, detail);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<AccessCodeListDto>>> ListerCodes()
    {
        var codes = await _service.ListerCodesAsync();
        return Ok(codes);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<AccessCodeDetailDto>> ObtenirCode(string id)
    {
        var detail = await _service.ObtenirCodeAsync(id);
        if (detail == null) return NotFound(new { message = "Code d'accès introuvable." });
        return Ok(detail);
    }

    [HttpDelete("{id}")]
    public async Task<ActionResult> DesactiverCode(string id)
    {
        var ok = await _service.DesactiverCodeAsync(id);
        if (!ok) return NotFound(new { message = "Code d'accès introuvable ou déjà désactivé." });
        return NoContent();
    }

    [HttpDelete("{id}/definitive")]
    public async Task<ActionResult> SupprimerCode(string id)
    {
        var ok = await _service.SupprimerCodeAsync(id);
        if (!ok) return NotFound(new { message = "Code d'accès introuvable." });
        return NoContent();
    }

    [HttpPost("{id}/reactiver")]
    public async Task<ActionResult> ReactiverCode(string id)
    {
        try
        {
            var ok = await _service.ReactiverCodeAsync(id);
            if (!ok) return NotFound(new { message = "Code d'accès introuvable ou déjà activé." });
            return NoContent();
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("{id}/renouveler")]
    public async Task<ActionResult<AccessCodeDetailDto>> RenouvelerCode(string id, [FromBody] AccessCodeRenewRequest dto)
    {
        try
        {
            var (detail, codePlain) = await _service.RenouvelerCodeAsync(id, dto);
            detail.codeAffichage = codePlain;
            return Ok(detail);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
