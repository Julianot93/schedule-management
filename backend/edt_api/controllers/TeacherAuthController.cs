using System;
using System.Threading.Tasks;
using edt_api.dtos;
using edt_api.services;
using Microsoft.AspNetCore.Mvc;

namespace edt_api.controllers;

[ApiController]
[Route("api/teacher-auth")]
public class TeacherAuthController : ControllerBase
{
    private readonly IUtilisateur _service;

    public TeacherAuthController(IUtilisateur service)
    {
        _service = service;
    }

    /// <summary>
    /// Étape 1: Vérifier l'identité de l'enseignant (matricule + email)
    /// </summary>
    [HttpPost("check-identity")]
    public async Task<ActionResult<TeacherIdentityCheckResultDto>> CheckIdentity([FromBody] TeacherIdentityCheckDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Matricule) || string.IsNullOrWhiteSpace(dto.Email))
        {
            return BadRequest(new TeacherIdentityCheckResultDto(false, "Matricule et email sont requis."));
        }

        var result = await _service.CheckTeacherIdentityAsync(dto.Matricule, dto.Email);
        
        if (!result.Success)
        {
            // Return 200 with success=false to prevent enumeration
            return Ok(result);
        }

        return Ok(result);
    }

    /// <summary>
    /// Étape 2: Envoyer un code OTP à l'email enregistré
    /// </summary>
    [HttpPost("send-otp")]
    public async Task<ActionResult<SendOtpResultDto>> SendOtp([FromBody] TeacherIdentityCheckDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Matricule) || string.IsNullOrWhiteSpace(dto.Email))
        {
            return BadRequest(new SendOtpResultDto(false, "Matricule et email sont requis."));
        }

        var result = await _service.SendTeacherOtpAsync(dto.Matricule, dto.Email);
        
        if (!result.Success)
        {
            return Ok(result); // Return 200 to prevent enumeration
        }

        return Ok(result);
    }

    /// <summary>
    /// Étape 3: Vérifier le code OTP
    /// </summary>
    [HttpPost("verify-otp")]
    public async Task<ActionResult<VerifyOtpResultDto>> VerifyOtp([FromBody] TeacherVerifyOtpDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Matricule) || string.IsNullOrWhiteSpace(dto.Code))
        {
            return BadRequest(new VerifyOtpResultDto(false, "Matricule et code sont requis.", dto.Matricule));
        }

        var result = await _service.VerifyTeacherOtpAsync(dto.Matricule, dto.Code);
        
        if (!result.Success)
        {
            return Ok(result);
        }

        return Ok(result);
    }

    /// <summary>
    /// Étape 4: Activer le compte en définissant le mot de passe
    /// </summary>
    [HttpPost("activate")]
    public async Task<ActionResult<ActivateTeacherResultDto>> Activate([FromBody] TeacherActivateDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Matricule) || string.IsNullOrWhiteSpace(dto.Code) || string.IsNullOrWhiteSpace(dto.Password))
        {
            return BadRequest(new ActivateTeacherResultDto(false, "Tous les champs sont requis."));
        }

        if (dto.Password != dto.PasswordConfirmation)
        {
            return BadRequest(new ActivateTeacherResultDto(false, "Les mots de passe ne correspondent pas."));
        }

        var result = await _service.ActivateTeacherAsync(dto.Matricule, dto.Password, dto.Code);
        
        if (!result.Success)
        {
            return BadRequest(result);
        }

        // Set cookie for web client
        if (dto.Client == "web" && result.Auth != null)
        {
            Response.Cookies.Append("jwt", result.Auth.token, new CookieOptions
            {
                HttpOnly = true,
                Secure = false, // Set to true in production with HTTPS
                SameSite = SameSiteMode.Lax,
                Expires = DateTime.UtcNow.AddHours(2)
            });
        }

        return Ok(result);
    }

    /// <summary>
    /// Connexion enseignant (après activation)
    /// </summary>
    [HttpPost("login")]
    public async Task<ActionResult<AuthDto>> Login([FromBody] LoginDto dto)
    {
        var user = await _service.getUserConnected(dto);
        if (user == null)
            return Unauthorized(new { success = false, message = "Identifiants incorrects. Veuillez vérifier votre email et votre mot de passe." });

        // Cet endpoint est réservé à l'espace Enseignant : le rôle réel
        // (base de données) doit être Enseignant, sinon refus avant cookie/token.
        if (!UtilisateurController.IsTeacherSpaceRole(user.role))
            return StatusCode(StatusCodes.Status403Forbidden, new { success = false, message = "Votre compte ne possède pas les autorisations nécessaires pour accéder à l'espace Enseignant." });

        if (dto.client == "web")
        {
            Response.Cookies.Append("jwt", user.token, new CookieOptions
            {
                HttpOnly = true,
                Secure = false,
                SameSite = SameSiteMode.Lax,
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
}