using edt_api.dtos;
using edt_api.models;

namespace edt_api.services;

public interface IAccessCodeService
{
    Task<(AccessCodeDetailDto detail, string codePlain)> GenererCodeAsync(AccessCodeCreateDto dto);
    Task<IEnumerable<AccessCodeListDto>> ListerCodesAsync();
    Task<AccessCodeDetailDto?> ObtenirCodeAsync(string id);
    Task<bool> DesactiverCodeAsync(string id);
    Task<bool> SupprimerCodeAsync(string id);
    Task<bool> ReactiverCodeAsync(string id);
    Task<(AccessCodeDetailDto detail, string codePlain)> RenouvelerCodeAsync(string id, AccessCodeRenewRequest dto);
    Task<AccessCodeValidateResponse> ValiderCodeAsync(int mentionId, int niveauId, string accessCode);
    Task<AccessSessionVerifyResponse> VerifierSessionAsync(string token);
    Task<bool> RevoquerSessionAsync(string token);
    bool CodeEstValidePourPromotion(string codeHash, string codeSalt, int mentionId, int niveauId, out CodeAccesEtudiant? code);
}
