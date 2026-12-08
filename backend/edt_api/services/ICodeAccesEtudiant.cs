using edt_api.dtos;
using edt_api.models;

namespace edt_api.services;

public interface ICodeAccesEtudiant
{
    Task<CodeAccesValideDto> ValiderCodeAsync(ValiderCodeDto dto);
    Task<bool> CodeExisteAsync(string codeAcces);
}
