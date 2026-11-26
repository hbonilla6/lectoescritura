using System.Security.Claims;
using Lectoescritura.Api.Auth;
using Lectoescritura.Api.Domain;
using Lectoescritura.Api.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Lectoescritura.Api.Controllers;

[ApiController]
[Route("api/auth")]
[EnableRateLimiting("auth")]
public class AuthController(
    UserManager<AppUser> usuarios,
    ITokenService tokens,
    IConfiguration config) : ControllerBase
{
    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<LoginRespuestaDto>> Login(LoginDto dto)
    {
        var usuario = await usuarios.FindByNameAsync(dto.Usuario);
        // Mismo mensaje para usuario inexistente, inactivo o clave errónea: no revela qué usuarios existen.
        var invalido = Unauthorized(new ProblemDetails { Title = "Usuario o contraseña incorrectos." });

        if (usuario is null || !usuario.Activo) return invalido;

        if (await usuarios.IsLockedOutAsync(usuario))
            return StatusCode(StatusCodes.Status423Locked,
                new ProblemDetails { Title = "Cuenta bloqueada temporalmente por intentos fallidos. Intenta en unos minutos." });

        if (!await usuarios.CheckPasswordAsync(usuario, dto.Password))
        {
            await usuarios.AccessFailedAsync(usuario);
            return invalido;
        }

        await usuarios.ResetAccessFailedCountAsync(usuario);
        var roles = (await usuarios.GetRolesAsync(usuario)).ToArray();
        var (token, expira) = tokens.Crear(usuario, roles);
        return new LoginRespuestaDto(token, expira, ComoInfo(usuario, roles));
    }

    /// <summary>Registro público de estudiantes. Desactivado por defecto: ver Auth:RegistroPublicoEstudiantes.</summary>
    [HttpPost("registro")]
    [AllowAnonymous]
    public async Task<ActionResult<UsuarioInfoDto>> Registro(RegistroEstudianteDto dto)
    {
        if (!config.GetValue<bool>("Auth:RegistroPublicoEstudiantes"))
            return NotFound();

        var usuario = new AppUser
        {
            UserName = dto.Usuario,
            NombreCompleto = dto.NombreCompleto.Trim(),
            Grado = dto.Grado.Trim(),
            Seccion = dto.Seccion?.Trim(),
        };
        var r = await usuarios.CreateAsync(usuario, dto.Password);
        if (!r.Succeeded) return ValidationProblem(Errores(r));

        await usuarios.AddToRoleAsync(usuario, Roles.Estudiante);
        return CreatedAtAction(nameof(Yo), ComoInfo(usuario, [Roles.Estudiante]));
    }

    [HttpGet("yo")]
    [Authorize]
    public async Task<ActionResult<UsuarioInfoDto>> Yo()
    {
        var usuario = await usuarios.FindByIdAsync(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        if (usuario is null || !usuario.Activo) return Unauthorized();
        return ComoInfo(usuario, (await usuarios.GetRolesAsync(usuario)).ToArray());
    }

    [HttpPost("cambiar-password")]
    [Authorize]
    public async Task<IActionResult> CambiarPassword(CambiarPasswordDto dto)
    {
        var usuario = await usuarios.FindByIdAsync(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        if (usuario is null || !usuario.Activo) return Unauthorized();

        var r = await usuarios.ChangePasswordAsync(usuario, dto.PasswordActual, dto.PasswordNueva);
        return r.Succeeded ? NoContent() : ValidationProblem(Errores(r));
    }

    internal static UsuarioInfoDto ComoInfo(AppUser u, string[] roles) =>
        new(u.Id, u.UserName ?? "", u.NombreCompleto, u.Grado, u.Seccion, roles);

    internal ValidationProblemDetails Errores(IdentityResult r)
    {
        var errores = r.Errors.GroupBy(e => e.Code).ToDictionary(g => g.Key, g => g.Select(e => e.Description).ToArray());
        return new ValidationProblemDetails(errores);
    }
}
