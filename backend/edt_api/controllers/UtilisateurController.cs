using System.Security.Claims;
using edt_api.config;
using edt_api.dtos;
using edt_api.models;
using edt_api.services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace edt_api.controllers;

[ApiController]
[Route("api/user")]
public class UtilisateurController : ControllerBase
{
    private readonly IUtilisateur _service;
    private readonly IMemoryCache _cache;

    public UtilisateurController(IUtilisateur service, IMemoryCache cache)
    {
        _service = service;
        _cache = cache;
    }

    [HttpGet]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<ActionResult<IEnumerable<ResponsableDto>>> GetAll()
        => Ok(await _service.getAllAsync());

    [HttpGet("all")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<ActionResult<IEnumerable<UserDto>>> GetAllUser()
        => Ok(await _service.getAllUserAsync());

    [HttpGet("teacher/info/{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<ActionResult<IEnumerable<ResponsableDto>>> GetInfo(string id)
        => Ok(await _service.getInfoTeacherAsync(id));

    [HttpGet("teacher")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<ActionResult<IEnumerable<EnseignantDto>>> GetAllTeacher()
        => Ok(await _service.getAllTeacherAsync());
    
    [HttpGet("teacher/actif")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<ActionResult<IEnumerable<EnseignantActiviteDto>>> GetSpecificTeacher()
        => Ok(await _service.getSpecificTeacher());

    [HttpGet("info")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<ActionResult<IEnumerable<UserDto>>> GetById([FromQuery] string id, [FromQuery] string role)
    {
        var res = await _service.getByIdAsync(id,  role);
        return res == null ? NotFound() : Ok(res);
    }

    [Authorize]
    [HttpGet("profile")]
    public IActionResult GetProfile()
    {
        var id = User.FindFirst("userId")?.Value;
        if (id == null) return Unauthorized();
        var user = _service.GetUtilisateurById(id);
        if (user == null) return Unauthorized();
        string role = user switch
        {
            Responsable => user.role,
            Enseignant => user.role,
            Administrateur => user.role,
            _ => "utilisateur"
        };
        return Ok(new {userId = id, userRole = role});
    }

    [HttpPost("responsable/register")]
    public async Task<ActionResult<ResponsableDto>> AddResponsable([FromBody] CreateResponsableDto dto)
    {
        var created = await _service.createAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = created.id }, created);
    }
    
    [HttpPost("register")]
    public async Task<ActionResult<EnseignantDto>> Register([FromBody] RegisterEnseignantDto dto)
    {
        var created = await _service.registerAsync(dto);
        if (created == null)
        {
            return NotFound(new {message= $"Email {dto.email} introuvable dans le systeme."});
        }
        return CreatedAtAction(nameof(GetById), new { id = created.id }, created);
    }

    [HttpPost("auth/verify")]
    public async Task<ActionResult> CheckEmailUser([FromBody] VerifyEmailDto dto)
    {
        var exists = await _service.checkEmailResponsable(dto.Email);

        if (!exists)
        {
            return NotFound(new
            {
                success = false,
                message = $"Email {dto.Email} est introuvable dans le système."
            });
        }

        return Ok(new
        {
            success = true,
            email = dto.Email
        });
    }

    [HttpPost("auth/reset-password")]
    public async Task<ActionResult> ResetPassword([FromBody] ResetPasswordDto dto)
    {
        if (string.IsNullOrEmpty(dto.Password) || dto.Password.Length < 6)
            return BadRequest(new { success = false, message = "Le mot de passe doit contenir au moins 6 caractères." });

        if (dto.Password != dto.PasswordConfirmation)
            return BadRequest(new { success = false, message = "Les mots de passe ne correspondent pas." });

        var ok = await _service.resetPasswordAsync(dto.Email, dto.Password);
        if (!ok)
            return NotFound(new { success = false, message = "Email introuvable dans le système." });

        return Ok(new { success = true });
    }

    [HttpPost("auth/send-code")]
    public async Task<ActionResult> SendVerificationCode([FromBody] SendCodeDto dto)
    {
        var ok = await _service.sendVerificationCodeAsync(dto.Email);
        if (!ok)
            return NotFound(new { success = false, message = "Cet email n'existe pas dans notre système." });

        return Ok(new { success = true, message = "Code de vérification envoyé par email." });
    }

    [HttpPost("auth/verify-code")]
    public async Task<ActionResult> VerifyCode([FromBody] VerifyCodeDto dto)
    {
        // Si on envoie juste le code (verify_only = true) -> étape 2 : vérification du code seulement
        if (dto.VerifyOnly)
        {
            if (string.IsNullOrEmpty(dto.Code))
                return BadRequest(new { success = false, message = "Veuillez saisir le code de vérification." });

            var okStep2 = await _service.verifyCodeOnlyAsync(dto.Email, dto.Code);
            if (!okStep2)
            {
                // Check if it's a lockout
                var attemptsKey = $"verify-failed:{dto.Email.Trim().ToLower()}";
                var attempts = _cache.Get<int>(attemptsKey);
                if (attempts >= 5)
                    return BadRequest(new { success = false, message = "Trop de tentatives échouées. Veuillez demander un nouveau code." });
                
                return BadRequest(new { success = false, message = "Code de vérification invalide ou expiré." });
            }

            // Code valide : on génère un token temporaire d'activation
            var activationToken = Guid.NewGuid().ToString();
            _cache.Set($"activation-token:{activationToken}", dto.Email, TimeSpan.FromMinutes(10));

            return Ok(new { success = true, message = "Code vérifié.", activationToken });
        }

        // Sinon -> étape 3 : activation complète (code + mot de passe + token)
        if (string.IsNullOrEmpty(dto.Code))
            return BadRequest(new { success = false, message = "Veuillez saisir le code de vérification." });

        if (string.IsNullOrEmpty(dto.ActivationToken))
            return BadRequest(new { success = false, message = "Token d'activation manquant. Veuillez revérifier le code." });

        if (string.IsNullOrEmpty(dto.Password) || dto.Password.Length < 6)
            return BadRequest(new { success = false, message = "Le mot de passe doit contenir au moins 6 caractères." });

        if (dto.Password != dto.PasswordConfirmation)
            return BadRequest(new { success = false, message = "Les mots de passe ne correspondent pas." });

        var okStep3 = await _service.verifyCodeAndActivateAsync(dto.Email, dto.Code, dto.Password, dto.ActivationToken);
        if (!okStep3)
        {
            var attemptsKey = $"verify-failed:{dto.Email.Trim().ToLower()}";
            var attempts = _cache.Get<int>(attemptsKey);
            if (attempts >= 5)
                return BadRequest(new { success = false, message = "Trop de tentatives échouées. Veuillez demander un nouveau code." });
            
            return BadRequest(new { success = false, message = "Code de vérification invalide ou expiré, ou token d'activation invalide." });
        }

        return Ok(new { success = true, message = "Compte activé avec succès." });
    }
    
    // Rôle réel (valeur en base) autorisés pour l'espace Administration
    private static readonly string[] AdminSpaceRoles = { "Admin", "Responsable", "Responsable_planning" };
    // Rôle réel autorisé pour l'espace Enseignant
    private static readonly string[] TeacherSpaceRoles = { "Enseignant" };

    private const string AdminSpaceMessage = "Votre compte ne possède pas les autorisations nécessaires pour accéder à l'espace Administration.";
    private const string TeacherSpaceMessage = "Votre compte ne possède pas les autorisations nécessaires pour accéder à l'espace Enseignant.";
    private const string InvalidCredentialsMessage = "Identifiants incorrects. Veuillez vérifier votre email et votre mot de passe.";

    private static bool HasRole(string? role, string[] allowedRoles)
        => role != null && allowedRoles.Any(r => string.Equals(r, role.Trim(), StringComparison.OrdinalIgnoreCase));

    public static bool IsAdminSpaceRole(string? role) => HasRole(role, AdminSpaceRoles);
    public static bool IsTeacherSpaceRole(string? role) => HasRole(role, TeacherSpaceRoles);

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto dto)
    {
        var user = await _service.getUserConnected(dto);
        if (user == null)
            return Unauthorized(new { success = false, message = InvalidCredentialsMessage });

        // Le rôle réel provient de la base (user.role, construit par le service
        // après vérification du mot de passe). L'espace demandé (dto.space)
        // ne sert qu'à sélectionner l'espace auquel l'utilisateur tente
        // d'accéder : jamais de confiance dans un rôle envoyé par le frontend.
        // Le cookie / le token ne sont émis qu'après cette validation.
        var space = dto.space?.Trim().ToLowerInvariant();
        if (!string.IsNullOrEmpty(space))
        {
            if (space == "admin" && !IsAdminSpaceRole(user.role))
                return StatusCode(StatusCodes.Status403Forbidden, new { success = false, message = AdminSpaceMessage });

            if (space == "teacher" && !IsTeacherSpaceRole(user.role))
                return StatusCode(StatusCodes.Status403Forbidden, new { success = false, message = TeacherSpaceMessage });

            if (space != "admin" && space != "teacher")
                return BadRequest(new { success = false, message = "Espace de connexion invalide." });
        }

        if (dto.client == "web")
        {
            Response.Cookies.Append("jwt", user.token, new CookieOptions
            {
                HttpOnly = true,
                Secure = false,
                SameSite = SameSiteMode.Strict,
                Expires = DateTime.UtcNow.AddHours(2)
            });

            return Ok(new { email = user.email, role = user.role });
        }
        
        return Ok(new
        {
            token = user.token,
            email = user.email,
            role = user.role
        });
    }
    
    [HttpPost("logout")]
    public IActionResult Logout()
    {
        Response.Cookies.Delete("jwt", new CookieOptions
        {
            HttpOnly = true,
            Secure = false,
            SameSite = SameSiteMode.Strict,
            Path = "/"
        });

        return Ok(new { message = "Déconnecté avec succès" });
    }

    [HttpPost("add/teacher")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<ActionResult<EnseignantDto>> Create([FromBody]CreateEnseignantDto dto)
    {
        var created = await _service.addAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = created.id }, created);
    }
    
    [HttpPost("teacher/import")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> ImportTeacher([FromBody] List<CreateEnseignantDto> dto)
    {
        var created = await _service.importEnseignant(dto);
        return created ? Ok() : BadRequest();
    }

    [HttpPost("create")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> CreateUser([FromBody] CreateUserDto dto)
    {
        var created = await _service.createUserAsync(dto);
        return created ? Ok() : BadRequest();
    }
    
    [HttpPut("{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> Update(string id, UpdateResponsableDto dto)
    {
        var ok = await _service.updateAsync(id, dto);
        return ok ? NoContent() : NotFound();
    }

    [HttpPut("{id}/status")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> SetStatus(string id, [FromBody] SetStatusDto dto)
    {
        var ok = await _service.setStatusAsync(id, dto.Active);
        return ok ? NoContent() : NotFound();
    }
    
    [HttpPut("teacher/{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> UpdateTeacher( string id,[FromBody] UpdateEnseignantDto dto)
    {
        var ok = await _service.updateTeacherAsync(id, dto);
        return ok ? NoContent() : NotFound();
    }

    [HttpDelete("{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> Delete(string id)
    {
        var ok = await _service.deleteAsync(id);
        return ok ? NoContent() : NotFound();
    }
    
    [HttpDelete("teacher/{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> DeleteTeacher(string id)
    {
        var ok = await _service.deleteTeacherAsync(id);
        return ok ? NoContent() : NotFound();
    }

    [HttpGet("deleted/responsables")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> GetDeletedResponsables()
        => Ok(await _service.getDeletedResponsablesAsync());

    [HttpGet("deleted/teachers")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> GetDeletedTeachers()
        => Ok(await _service.getDeletedTeachersAsync());

    [HttpPut("restore/responsable/{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> RestoreResponsable(string id)
    {
        var ok = await _service.restoreAsync(id);
        return ok ? NoContent() : NotFound();
    }

    [HttpPut("restore/teacher/{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> RestoreTeacher(string id)
    {
        var ok = await _service.restoreTeacherAsync(id);
        return ok ? NoContent() : NotFound();
    }

    [HttpDelete("permanent/responsable/{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> PermanentDeleteResponsable(string id)
    {
        var ok = await _service.permanentDeleteAsync(id);
        return ok ? NoContent() : NotFound();
    }

    [HttpDelete("permanent/teacher/{id}")]
    [Authorize(Policy = "ResponsableOrAdmin")]
    public async Task<IActionResult> PermanentDeleteTeacher(string id)
    {
        var ok = await _service.permanentDeleteTeacherAsync(id);
        return ok ? NoContent() : NotFound();
    }
}