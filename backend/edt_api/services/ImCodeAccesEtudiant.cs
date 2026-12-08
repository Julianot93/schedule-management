using edt_api.config;
using edt_api.dtos;
using edt_api.models;
using Microsoft.EntityFrameworkCore;

namespace edt_api.services;

public class ImCodeAccesEtudiant : ICodeAccesEtudiant
{
    private readonly AppDbContext _db;
    private readonly AccessSessionService _session;

    public ImCodeAccesEtudiant(AppDbContext db, AccessSessionService session)
    {
        _db = db;
        _session = session;
    }

    public async Task<CodeAccesValideDto> ValiderCodeAsync(ValiderCodeDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.codeAcces))
        {
            return new CodeAccesValideDto
            {
                estValide = false,
                message = "Le code d'accès est requis."
            };
        }

        var codes = await _db.CodesAccesEtudiants
            .Include(c => c.mention)
            .Include(c => c.niveau)
            .Where(c => c.estActive)
            .ToListAsync();

        CodeAccesEtudiant? match = null;
        foreach (var c in codes)
        {
            if (_session.VerifyCode(dto.codeAcces.Trim(), c.codeHash, c.codeSalt))
            {
                match = c;
                break;
            }
        }

        if (match == null)
        {
            return new CodeAccesValideDto
            {
                estValide = false,
                message = "Code d'accès invalide."
            };
        }

        if (match.dateExpiration.HasValue && match.dateExpiration.Value < DateTime.UtcNow)
        {
            return new CodeAccesValideDto
            {
                estValide = false,
                message = "Ce code d'accès a expiré."
            };
        }

        return new CodeAccesValideDto
        {
            estValide = true,
            codeAcces = match.codeHash,
            mentionId = match.mentionId,
            niveauId = match.niveauId,
            mentionNom = match.mention?.nomMent,
            niveauIntitule = match.niveau?.intitule,
            message = "Code d'accès validé."
        };
    }

    public async Task<bool> CodeExisteAsync(string codeAcces)
    {
        var codes = await _db.CodesAccesEtudiants
            .Where(c => c.estActive)
            .ToListAsync();

        foreach (var c in codes)
        {
            if (_session.VerifyCode(codeAcces, c.codeHash, c.codeSalt))
            {
                return true;
            }
        }

        return false;
    }
}
