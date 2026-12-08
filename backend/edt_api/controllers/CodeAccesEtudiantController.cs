using edt_api.dtos;
using edt_api.services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace edt_api.controllers;

[ApiController]
[Route("api/etudiant")]
[Authorize]
public class CodeAccesEtudiantController : ControllerBase
{
    private readonly ICodeAccesEtudiant _codeAccesService;

    public CodeAccesEtudiantController(ICodeAccesEtudiant codeAccesService)
    {
        _codeAccesService = codeAccesService;
    }

    [HttpPost("valider-code")]
    public async Task<ActionResult<CodeAccesValideDto>> ValiderCode([FromBody] ValiderCodeDto dto)
    {
        var resultat = await _codeAccesService.ValiderCodeAsync(dto);
        if (!resultat.estValide)
        {
            return BadRequest(resultat);
        }
        return Ok(resultat);
    }
}
