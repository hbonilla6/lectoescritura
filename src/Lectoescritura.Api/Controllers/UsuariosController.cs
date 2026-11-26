using System.Security.Claims;
using Lectoescritura.Api.Domain;
using Lectoescritura.Api.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Lectoescritura.Api.Controllers;

/// <summary>
/// El administrador gestiona a todos. Un docente solo crea y ve estudiantes.
/// </summary>
[ApiController]
[Route("api/usuarios")]
[Authorize(Roles = Roles.Personal)]
public class UsuariosController(UserManager<AppUser> usuarios, RoleManager<IdentityRole> roles) : ControllerBase
{
    private bool EsAdmin => User.IsInRole(Roles.Administrador);

    [HttpGet]
    public async Task<ActionResult<Pagina<UsuarioListaDto>>> Listar(
        string? rol, string? grado, string? q, int pagina = 1, int tamano = 20)
    {
        pagina = Math.Max(1, pagina);
        tamano = Math.Clamp(tamano, 1, 100);

        // Un docente solo puede ver estudiantes.
        if (!EsAdmin) rol = Roles.Estudiante;

        var consulta = usuarios.Users.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(rol))
        {
            var r = await roles.FindByNameAsync(rol);
            if (r is null) return BadRequest(new ProblemDetails { Title = "Rol no válido." });
            var ids = (await usuarios.GetUsersInRoleAsync(rol)).Select(u => u.Id).ToList();
            consulta = consulta.Where(u => ids.Contains(u.Id));
        }
        if (!string.IsNullOrWhiteSpace(grado)) consulta = consulta.Where(u => u.Grado == grado);
        if (!string.IsNullOrWhiteSpace(q))
        {
            var t = q.Trim().ToLower();
            consulta = consulta.Where(u => u.NombreCompleto.ToLower().Contains(t) || u.UserName!.ToLower().Contains(t));
        }

        var total = await consulta.CountAsync();
        var pag = await consulta.OrderBy(u => u.NombreCompleto).Skip((pagina - 1) * tamano).Take(tamano).ToListAsync();

        var items = new List<UsuarioListaDto>();
        foreach (var u in pag)
            items.Add(new UsuarioListaDto(u.Id, u.UserName ?? "", u.NombreCompleto, u.Grado, u.Seccion, u.Activo,
                (await usuarios.GetRolesAsync(u)).ToArray()));
        return new Pagina<UsuarioListaDto>(items, total, pagina, tamano);
    }

    [HttpPost]
    public async Task<ActionResult<UsuarioInfoDto>> Crear(CrearUsuarioDto dto)
    {
        if (!Roles.Todos.Contains(dto.Rol))
            return BadRequest(new ProblemDetails { Title = $"Rol no válido. Usa: {string.Join(", ", Roles.Todos)}." });
        if (!EsAdmin && dto.Rol != Roles.Estudiante)
            return Forbid();
        if (dto.Rol == Roles.Estudiante && string.IsNullOrWhiteSpace(dto.Grado))
            return ValidationProblem(new ValidationProblemDetails(
                new Dictionary<string, string[]> { [nameof(dto.Grado)] = ["El grado es obligatorio para estudiantes."] }));

        var usuario = new AppUser
        {
            UserName = dto.Usuario,
            NombreCompleto = dto.NombreCompleto.Trim(),
            Grado = dto.Rol == Roles.Estudiante ? dto.Grado!.Trim() : null,
            Seccion = dto.Rol == Roles.Estudiante ? dto.Seccion?.Trim() : null,
        };
        var r = await usuarios.CreateAsync(usuario, dto.Password);
        if (!r.Succeeded)
            return ValidationProblem(new ValidationProblemDetails(
                r.Errors.GroupBy(e => e.Code).ToDictionary(g => g.Key, g => g.Select(e => e.Description).ToArray())));

        await usuarios.AddToRoleAsync(usuario, dto.Rol);
        return StatusCode(StatusCodes.Status201Created, AuthController.ComoInfo(usuario, [dto.Rol]));
    }

    [HttpPost("{id}/desactivar")]
    public Task<IActionResult> Desactivar(string id) => CambiarActivo(id, false);

    [HttpPost("{id}/activar")]
    public Task<IActionResult> Activar(string id) => CambiarActivo(id, true);

    /// <summary>
    /// Para el niño que olvidó su contraseña: el docente le asigna una nueva (y se desbloquea la cuenta).
    /// Un docente solo puede hacerlo con estudiantes; el administrador, con cualquiera.
    /// </summary>
    [HttpPost("{id}/restablecer-password")]
    public async Task<IActionResult> RestablecerPassword(string id, RestablecerPasswordDto dto)
    {
        var usuario = await usuarios.FindByIdAsync(id);
        if (usuario is null) return NotFound();
        if (!EsAdmin && !await usuarios.IsInRoleAsync(usuario, Roles.Estudiante)) return Forbid();

        if (await usuarios.HasPasswordAsync(usuario))
        {
            var quitar = await usuarios.RemovePasswordAsync(usuario);
            if (!quitar.Succeeded) return ValidationProblem(Errores(quitar));
        }
        var poner = await usuarios.AddPasswordAsync(usuario, dto.PasswordNueva);
        if (!poner.Succeeded) return ValidationProblem(Errores(poner));

        await usuarios.SetLockoutEndDateAsync(usuario, null);
        await usuarios.ResetAccessFailedCountAsync(usuario);
        return NoContent();
    }

    private ValidationProblemDetails Errores(IdentityResult r) =>
        new(r.Errors.GroupBy(e => e.Code).ToDictionary(g => g.Key, g => g.Select(e => e.Description).ToArray()));

    private async Task<IActionResult> CambiarActivo(string id, bool activo)
    {
        var usuario = await usuarios.FindByIdAsync(id);
        if (usuario is null) return NotFound();
        if (usuario.Id == User.FindFirstValue(ClaimTypes.NameIdentifier))
            return BadRequest(new ProblemDetails { Title = "No puedes desactivar tu propia cuenta." });

        if (!EsAdmin && !await usuarios.IsInRoleAsync(usuario, Roles.Estudiante))
            return Forbid();

        usuario.Activo = activo;
        await usuarios.UpdateAsync(usuario);
        return NoContent();
    }
}
