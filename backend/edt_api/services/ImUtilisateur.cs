using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using edt_api.config;
using edt_api.dtos;
using Microsoft.EntityFrameworkCore;
using AutoMapper;
using edt_api.models;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.IdentityModel.Tokens;

namespace edt_api.services;

public class ImUtilisateur : IUtilisateur
{
    private readonly AppDbContext _db;
    private readonly IMapper _mapper;
    private readonly IConfiguration _config;
    private readonly IEmailService _email;
    private readonly IMemoryCache _cache;

    public ImUtilisateur(AppDbContext db, IMapper mapper, IConfiguration config, IEmailService email, IMemoryCache cache)
    {
        _db = db;
        _mapper = mapper;
        _config = config;
        _email = email;
        _cache = cache;
    }

    private static string CodeKey(string email) => $"verify-code:{email.Trim().ToLower()}";
    
    public async Task<IEnumerable<ResponsableDto>> getAllAsync()
    {
        var responsable = await _db.Responsables.Include(r => r.Authentifications).ToListAsync();
        return _mapper.Map<IEnumerable<ResponsableDto>>(responsable);
    }

    public async Task<IEnumerable<UserDto>> getAllUserAsync()
    {
        var users = await _db.Utilisateurs.Include(u => u.Authentifications)
            .Where(u => u.Authentifications.FirstOrDefault()!.email != "" && u.idUt == u.Authentifications.FirstOrDefault()!.utilisateurId)
            .ToListAsync();
        return _mapper.Map<IEnumerable<UserDto>>(users);
    }

    public async Task<IEnumerable<EnseignantDto>> getAllTeacherAsync()
    {
        var enseignant = await _db.Enseignants.Include(e => e.Authentifications).ToListAsync();
        return _mapper.Map<IEnumerable<EnseignantDto>>(enseignant);
    }

    public async Task<IEnumerable<EnseignantActiviteDto>> getSpecificTeacher()
    {
        var activites = await _db.Activites
            .Include(a => a.enseignant)
            .Include(a => a.matiere)
            .ToListAsync();
        return _mapper.Map<IEnumerable<EnseignantActiviteDto>>(activites);
    }
    
    public async Task<IEnumerable<EnseignantInfoDto>> getInfoTeacherAsync(string id)
    {
        List<Enseignant> info = new List<Enseignant>();
        
        if (id == "all")
        {
            info = await _db.Enseignants
                .Include(e => e.activites)
                .ThenInclude(ens => ens.matiere)
                .Include(e => e.Authentifications)
                .ToListAsync();
        }
        else
        {
            info = await _db.Enseignants
                .Include(e => e.activites)
                .ThenInclude(ens => ens.matiere)
                .Include(e => e.Authentifications)
                .Where(e => e.idUt == id)
                .ToListAsync();
        }

        var grouped = info.Select(e =>
            new EnseignantInfoDto
            (
                nom: e.nom,
                prenom: e.prenom,
                grade: e.grade,
                email: e.Authentifications?.FirstOrDefault()?.email ?? "N/A",
                matiereInfo: e.activites
                    .GroupBy(ens => ens.matiere?.nomMat ?? "N/A")
                    .Select(g => new MatiereInfoDto
                    (
                        matiere: g.Key,
                        hPrevue: g.FirstOrDefault()?.matiere?.nbHor ?? 0,
                        hEffectue: g
                            .Where(ens => ens.statusActivite == "Accompli")
                            .Sum(ens => ens.heureEffectue)
                    )).ToList()
            ));
        return grouped;
    }

    public async Task<IEnumerable<UserDto>> getByIdAsync(string id, string role)
    {
        var res = await _db.Utilisateurs.Include(a => a.Authentifications).Where(e=> e.idUt == id && e.role == role).ToListAsync();
        if (res == null) return null;
        return _mapper.Map<IEnumerable<UserDto>>(res);
    }
    
    public Utilisateur? GetUtilisateurById(string id)
    {
        return _db.Utilisateurs.FirstOrDefault(u => u.idUt == id);
    }

    public async Task<AuthDto> getUserConnected(LoginDto dto)
    {
        var res = await _db.Authentifications
            .Where(e => e.email == dto.email)
            .FirstOrDefaultAsync();
        
        if (res == null) return null;
        
        var hasher = new PasswordHasher<Authentification>();
        var result = hasher.VerifyHashedPassword(res, res.mdp, dto.mdp);

        if (result != PasswordVerificationResult.Success) return null;

        var users = await _db.Utilisateurs
            .FirstOrDefaultAsync(i => i.idUt == res.utilisateurId);

        if (users == null) return null;

        string role = users switch
        {
            Responsable => users.role,
            Enseignant => users.role,
            Administrateur => users.role,
            _ => "utilisateur"
        };
        
        var claims = new[]
        {
            new Claim("userId", res.utilisateurId),
            new Claim("email", res.email),
            new Claim("role", role)
        };
        
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _config["Jwt:Issuer"],
            audience: _config["Jwt:Audience"],
            claims: claims,
            expires: DateTime.Now.AddHours(2),
            signingCredentials: creds
        );
        
        string jwtToken = new JwtSecurityTokenHandler().WriteToken(token);
        
        return new AuthDto(res.email, role, jwtToken);
    }

    public async Task<ResponsableDto> createAsync(CreateResponsableDto dto)
    {
        var res = new Responsable
        {
            nom = dto.nom,
            prenom = dto.prenom,
            telephone = dto.phone,
            adresse = dto.adresse,
            genre = dto.genre,
            role = dto.fonction,
        };
        
        _db.Responsables.Add(res);
        await _db.SaveChangesAsync();

        return new ResponsableDto(
            res.idUt,
            res.nom,
            res.prenom,
            res.telephone,
            res.role,
            res.genre,
            res.adresse,
            ""
        );
    }

    public async Task<bool> createUserAsync(CreateUserDto dto)
    {
        if(dto.role == "Enseignant")
        {
            var res = await _db.Utilisateurs.FirstOrDefaultAsync(r => r.idUt == dto.id);
            if (res == null) return false;

            var auth = new Authentification
            {
                email = dto.email,
                mdp = "",
                utilisateurId = res.idUt,
                isActive = false,
                status = "Inactif",
                createdAt = DateTime.Now
            };
        
            _db.Authentifications.Add(auth);
            await _db.SaveChangesAsync();

            return true;
        }
        else
        {
            var respo = new Responsable
            {
                nom = dto.nom,
                prenom = dto.prenom,
                telephone = "",
                adresse = "",
                genre = "",
                role = dto.role,
            };
            _db.Responsables.Add(respo);
            await _db.SaveChangesAsync();

            var res_auth = new Authentification
            {
                email = dto.email,
                username = dto.username,
                mdp = "",
                utilisateurId = respo.idUt,
                isActive = false,
                status = "Inactif",
                createdAt = DateTime.Now
            };
        
            _db.Authentifications.Add(res_auth);
            await _db.SaveChangesAsync();
        }
        return true;
        
    }

    public async Task<bool> importEnseignant(List<CreateEnseignantDto> enseignants)
    {
        if (enseignants == null || !enseignants.Any())
            return false;

        var existants = await _db.Utilisateurs
            .Select(e => new { e.nom, e.prenom, e.telephone })
            .ToListAsync();

        var nouveauxEnseignants = new List<Enseignant>();

        foreach (var ens in enseignants)
        {
            bool existe = existants.Any(e =>
                e.nom == ens.nom &&
                e.prenom == ens.prenom &&
                e.telephone == ens.phone
            );

            if (existe)
                continue; 

            nouveauxEnseignants.Add(new Enseignant
            {
                nom = ens.nom,
                prenom = ens.prenom,
                telephone = "+261"+ens.phone,
                adresse = ens.adresse,
                genre = ens.genre,
                grade = ens.grade,
                role = "Enseignant"
            });
        }

        if (nouveauxEnseignants.Any())
        {
            _db.Enseignants.AddRange(nouveauxEnseignants);
            await _db.SaveChangesAsync();
        }
        return true;
    }
    
    public async Task<EnseignantDto> addAsync(CreateEnseignantDto dto)
    {
        var res = new Enseignant()
        {
            nom = dto.nom,
            prenom = dto.prenom,
            telephone = dto.phone,
            adresse = dto.adresse,
            genre = dto.genre,
            grade = dto.grade,
            role = "Enseignant"
        };
    

        return new EnseignantDto(
            res.idUt,
            res.nom,
            res.prenom,
            res.telephone,
            res.grade,
            res.genre,
            res.adresse,
            ""
        );
    }

    public async Task<EnseignantDto?> registerAsync(RegisterEnseignantDto dto)
    {
        List<EnseignantDto> res = new List<EnseignantDto>();
        
        var auth = await _db.Authentifications
            .FirstOrDefaultAsync(a => a.email == dto.email);
        
        if (auth == null)
            return null; 
        
        if (!string.IsNullOrEmpty(auth.mdp))
            throw new Exception("Compte déjà activé");
        
        var hasher = new PasswordHasher<Utilisateur>();
        var hashedPassword = hasher.HashPassword(null!, dto.mdp);
        
        auth.mdp = hashedPassword;
        auth.isActive = true;
        auth.status = "Actif";
        
        await _db.SaveChangesAsync();
         
        var enseignant = await _db.Enseignants.FirstAsync(e => e.idUt == auth.utilisateurId);
        res.Add(new EnseignantDto(
            enseignant.idUt,
            enseignant.nom,
            enseignant.prenom,
            enseignant.telephone,
            enseignant.grade,
            enseignant.genre,
            enseignant.adresse,
            ""
            // checked_info.Authentifications.Select(e => e.email)
            // auth.email
        ));

        return res.First();
    }

    public async Task<bool> checkEmailResponsable(string email)
    {
        return await _db.Authentifications
            .AnyAsync(a => a.email == email);
    }

    public async Task<VerifyEmailResultDto> verifyEmailForActivationAsync(string email)
    {
        var auth = await _db.Authentifications.FirstOrDefaultAsync(a => a.email == email);
        if (auth == null)
            return new VerifyEmailResultDto(false, "Cet email n'existe pas dans notre système.");

        if (!string.IsNullOrEmpty(auth.mdp))
            return new VerifyEmailResultDto(false, "Ce compte est déjà activé. Veuillez vous connecter.");

        var user = await _db.Utilisateurs.FindAsync(auth.utilisateurId);
        var name = user == null ? string.Empty : $"{user.prenom} {user.nom}".Trim();

        return new VerifyEmailResultDto(true, User: new VerifyEmailUserDto(name, email));
    }

    public async Task<bool> resetPasswordAsync(string email, string password)
    {
        var auth = await _db.Authentifications.FirstOrDefaultAsync(a => a.email == email);
        if (auth == null) return false;

        var hasher = new PasswordHasher<Utilisateur>();
        auth.mdp = hasher.HashPassword(null!, password);
        auth.isActive = true;
        auth.status = "Actif";

        await _db.SaveChangesAsync();
        return true;
    }

public async Task<bool> sendVerificationCodeAsync(string email)
    {
        var auth = await _db.Authentifications.FirstOrDefaultAsync(a => a.email == email);
        if (auth == null) return false;

        var code = RandomNumberGenerator.GetInt32(100000, 1000000).ToString();
        _cache.Set(CodeKey(email), code, TimeSpan.FromMinutes(10));

        // Reset failed attempts on new code
        _cache.Remove(FailedAttemptsKey(email));

        await _email.SendVerificationCodeAsync(email, code);
        return true;
    }

    public async Task<bool> verifyCodeAndActivateAsync(string email, string code, string password, string activationToken)
    {
        var key = CodeKey(email);
        if (!_cache.TryGetValue(key, out var cached) || cached is not string expected)
            return false;

        // Check failed attempts
        if (await IsLockedOutAsync(email))
            return false;

        if (expected != code)
        {
            await IncrementFailedAttemptsAsync(email);
            return false;
        }

        // Vérifier le token d'activation
        var tokenKey = $"activation-token:{activationToken}";
        if (!_cache.TryGetValue(tokenKey, out var cachedEmail) || cachedEmail is not string tokenEmail || tokenEmail != email)
            return false;

        var auth = await _db.Authentifications.FirstOrDefaultAsync(a => a.email == email);
        if (auth == null) return false;

        var hasher = new PasswordHasher<Utilisateur>();
        auth.mdp = hasher.HashPassword(null!, password);
        auth.isActive = true;
        auth.status = "Actif";

        await _db.SaveChangesAsync();
        _cache.Remove(key);
        _cache.Remove(tokenKey);
        _cache.Remove(FailedAttemptsKey(email));
        return true;
    }

    public async Task<bool> verifyCodeOnlyAsync(string email, string code)
    {
        var key = CodeKey(email);
        if (!_cache.TryGetValue(key, out var cached) || cached is not string expected)
            return false;

        // Check failed attempts
        if (await IsLockedOutAsync(email))
            return false;

        if (expected != code)
        {
            await IncrementFailedAttemptsAsync(email);
            return false;
        }

        // Code valide - reset failed attempts
        _cache.Remove(FailedAttemptsKey(email));
        return true;
    }

    private const int MaxFailedAttempts = 5;
    private static string FailedAttemptsKey(string email) => $"verify-failed:{email.Trim().ToLower()}";

    private async Task<bool> IsLockedOutAsync(string email)
    {
        var attempts = _cache.Get<int>(FailedAttemptsKey(email));
        return attempts >= MaxFailedAttempts;
    }

    private async Task IncrementFailedAttemptsAsync(string email)
    {
        var key = FailedAttemptsKey(email);
        var attempts = _cache.Get<int>(key);
        _cache.Set(key, attempts + 1, TimeSpan.FromMinutes(15));
    }

    public async Task<bool> updateAsync(string id, UpdateResponsableDto dto)
    {
        var res = await _db.Responsables.FindAsync(id);
        if (res == null) return false;
        
        _mapper.Map(dto, res);
        await _db.SaveChangesAsync();
        return true;
    }
    
    public async Task<bool> updateTeacherAsync(string id, UpdateEnseignantDto dto)
    {
        var res = await _db.Enseignants.FindAsync(id);
        if (res == null) return false;
        
        _mapper.Map(dto, res);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> deleteAsync(string id)
    {
        var res = await _db.Responsables.FindAsync(id);
        if (res == null) return false;
        
        res.IsDeleted = true;
        res.DeletedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }
    
    public async Task<bool> deleteTeacherAsync(string id)
    {
        var res = await _db.Enseignants.FindAsync(id);
        if (res == null) return false;

        res.IsDeleted = true;
        res.DeletedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> setStatusAsync(string id, bool active)
    {
        var auth = await _db.Authentifications.FirstOrDefaultAsync(a => a.utilisateurId == id);
        if (auth == null) return false;

        auth.isActive = active;
        auth.status = active ? "Actif" : "Inactif";
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> restoreAsync(string id)
    {
        var res = await _db.Responsables.IgnoreQueryFilters().FirstOrDefaultAsync(r => r.idUt == id);
        if (res == null) return false;
        res.IsDeleted = false;
        res.DeletedAt = null;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> restoreTeacherAsync(string id)
    {
        var res = await _db.Enseignants.IgnoreQueryFilters().FirstOrDefaultAsync(r => r.idUt == id);
        if (res == null) return false;
        res.IsDeleted = false;
        res.DeletedAt = null;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> permanentDeleteAsync(string id)
    {
        var res = await _db.Responsables.IgnoreQueryFilters().FirstOrDefaultAsync(r => r.idUt == id);
        if (res == null) return false;
        _db.Responsables.Remove(res);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> permanentDeleteTeacherAsync(string id)
    {
        var res = await _db.Enseignants.IgnoreQueryFilters().FirstOrDefaultAsync(r => r.idUt == id);
        if (res == null) return false;
        _db.Enseignants.Remove(res);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<IEnumerable<ResponsableDto>> getDeletedResponsablesAsync()
    {
        var res = await _db.Responsables.IgnoreQueryFilters()
            .Where(r => r.IsDeleted)
            .Include(r => r.Authentifications)
            .ToListAsync();
        return _mapper.Map<IEnumerable<ResponsableDto>>(res);
    }

    public async Task<IEnumerable<EnseignantDto>> getDeletedTeachersAsync()
    {
        var res = await _db.Enseignants.IgnoreQueryFilters()
            .Where(r => r.IsDeleted)
            .Include(r => r.Authentifications)
            .ToListAsync();
        return _mapper.Map<IEnumerable<EnseignantDto>>(res);
    }
}