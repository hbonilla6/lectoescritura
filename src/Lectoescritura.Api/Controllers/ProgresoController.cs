using System.Security.Claims;
using Lectoescritura.Api.Data;
using Lectoescritura.Api.Domain;
using Lectoescritura.Api.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Lectoescritura.Api.Controllers;

[ApiController]
[Route("api/progreso")]
[Authorize]
public class ProgresoController(AppDbContext db, UserManager<AppUser> usuarios) : ControllerBase
{
    private string UsuarioId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    private bool EsPersonal => User.IsInRole(Roles.Administrador) || User.IsInRole(Roles.Docente);

    [HttpPost("lecturas")]
    [Authorize(Roles = Roles.Estudiante)]
    public async Task<IActionResult> MarcarLectura(LecturaCompletadaDto dto)
    {
        var aprobado = dto.Tipo switch
        {
            TipoContenido.Cuento => await db.Cuentos.AnyAsync(c => c.Id == dto.ContenidoId && c.Estado == EstadoRevision.Aprobado),
            TipoContenido.Poema => await db.Poemas.AnyAsync(c => c.Id == dto.ContenidoId && c.Estado == EstadoRevision.Aprobado),
            TipoContenido.Refran => await db.Refranes.AnyAsync(c => c.Id == dto.ContenidoId && c.Estado == EstadoRevision.Aprobado),
            _ => false,
        };
        if (!aprobado) return NotFound();

        // Idempotente: marcar dos veces la misma lectura no duplica el registro.
        var ya = await db.Lecturas.AnyAsync(l => l.UsuarioId == UsuarioId && l.Tipo == dto.Tipo && l.ContenidoId == dto.ContenidoId);
        if (!ya)
        {
            db.Lecturas.Add(new LecturaCompletada { UsuarioId = UsuarioId, Tipo = dto.Tipo, ContenidoId = dto.ContenidoId });
            try { await db.SaveChangesAsync(); }
            catch (DbUpdateException) { /* carrera con otra petición idéntica: el índice único ya lo registró */ }
        }
        return NoContent();
    }

    /// <summary>Qué textos ya leyó el estudiante: la interfaz los marca como leídos y sugiere el siguiente.</summary>
    [HttpGet("lecturas")]
    [Authorize(Roles = Roles.Estudiante)]
    public async Task<IReadOnlyList<LecturaItemDto>> MisLecturas() =>
        await db.Lecturas.AsNoTracking().Where(l => l.UsuarioId == UsuarioId)
            .OrderBy(l => l.FechaUtc).Select(l => new LecturaItemDto(l.Tipo, l.ContenidoId)).ToListAsync();

    [HttpPost("puntajes")]
    [Authorize(Roles = Roles.Estudiante)]
    public async Task<IActionResult> RegistrarPuntaje(PuntajeCrearDto dto)
    {
        db.Puntajes.Add(new PuntajeJuego { UsuarioId = UsuarioId, Juego = dto.Juego, Nivel = dto.Nivel, Puntaje = dto.Puntaje });
        await db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>Progreso del estudiante autenticado.</summary>
    [HttpGet("mio")]
    [Authorize(Roles = Roles.Estudiante)]
    public Task<ResumenProgresoDto> Mio() => Resumen(UsuarioId);

    /// <summary>Progreso de un estudiante concreto, para el docente.</summary>
    [HttpGet("estudiantes/{id}")]
    [Authorize(Roles = Roles.Personal)]
    public async Task<ActionResult<ResumenProgresoDto>> DeEstudiante(string id)
    {
        var u = await usuarios.FindByIdAsync(id);
        if (u is null || !await usuarios.IsInRoleAsync(u, Roles.Estudiante)) return NotFound();
        return await Resumen(id);
    }

    /// <summary>Reporte del grupo: un renglón por estudiante.</summary>
    [HttpGet("reporte")]
    [Authorize(Roles = Roles.Personal)]
    public async Task<ActionResult<IReadOnlyList<ReporteEstudianteDto>>> Reporte(string? grado, string? seccion)
    {
        var estudiantes = (await usuarios.GetUsersInRoleAsync(Roles.Estudiante)).Where(u => u.Activo);
        if (!string.IsNullOrWhiteSpace(grado)) estudiantes = estudiantes.Where(u => u.Grado == grado);
        if (!string.IsNullOrWhiteSpace(seccion)) estudiantes = estudiantes.Where(u => u.Seccion == seccion);
        var lista = estudiantes.OrderBy(u => u.NombreCompleto).ToList();
        var ids = lista.Select(u => u.Id).ToList();

        var lecturas = await db.Lecturas.AsNoTracking().Where(l => ids.Contains(l.UsuarioId))
            .GroupBy(l => l.UsuarioId).Select(g => new { Id = g.Key, N = g.Count(), Ult = g.Max(x => x.FechaUtc) }).ToListAsync();
        var juegos = await db.Puntajes.AsNoTracking().Where(p => ids.Contains(p.UsuarioId))
            .GroupBy(p => p.UsuarioId).Select(g => new { Id = g.Key, N = g.Count(), Suma = g.Sum(x => x.Puntaje), Ult = g.Max(x => x.FechaUtc) }).ToListAsync();

        return lista.Select(u =>
        {
            var l = lecturas.FirstOrDefault(x => x.Id == u.Id);
            var j = juegos.FirstOrDefault(x => x.Id == u.Id);
            DateTime? ultima = new[] { l?.Ult, j?.Ult }.Where(d => d.HasValue).DefaultIfEmpty().Max();
            return new ReporteEstudianteDto(u.Id, u.UserName ?? "", u.NombreCompleto, u.Grado, u.Seccion,
                l?.N ?? 0, j?.N ?? 0, j?.Suma ?? 0, ultima);
        }).ToList();
    }

    private async Task<ResumenProgresoDto> Resumen(string usuarioId)
    {
        var porTipo = await db.Lecturas.AsNoTracking().Where(l => l.UsuarioId == usuarioId)
            .GroupBy(l => l.Tipo).Select(g => new { Tipo = g.Key, N = g.Count() }).ToListAsync();
        int De(TipoContenido t) => porTipo.FirstOrDefault(x => x.Tipo == t)?.N ?? 0;

        var juegos = await db.Puntajes.AsNoTracking().Where(p => p.UsuarioId == usuarioId)
            .GroupBy(p => p.Juego)
            .Select(g => new ResumenJuegoDto(g.Key, g.Count(), g.Max(x => x.Puntaje), g.Average(x => x.Puntaje)))
            .ToListAsync();

        return new ResumenProgresoDto(porTipo.Sum(x => x.N),
            De(TipoContenido.Cuento), De(TipoContenido.Poema), De(TipoContenido.Refran), juegos);
    }
}
