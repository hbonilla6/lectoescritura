using System.Security.Claims;
using Lectoescritura.Api.Data;
using Lectoescritura.Api.Domain;
using Lectoescritura.Api.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Lectoescritura.Api.Controllers;

/// <summary>Preguntas de comprensión por cuento y por poema. Solo el personal ve la clave de respuestas.</summary>
[ApiController]
[Route("api/preguntas")]
[Authorize]
public class PreguntasController(AppDbContext db) : ControllerBase
{
    private bool EsPersonal => User.IsInRole(Roles.Administrador) || User.IsInRole(Roles.Docente);

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<PreguntaDto>>> Listar(TipoContenido tipo, int contenidoId)
    {
        if (tipo == TipoContenido.Refran)
            return BadRequest(new ProblemDetails { Title = "Solo hay preguntas para cuentos y poemas." });
        if (!await ContenidoVisible(tipo, contenidoId)) return NotFound();

        var preguntas = await db.Preguntas.AsNoTracking().Include(p => p.Opciones)
            .Where(p => p.Tipo == tipo && p.ContenidoId == contenidoId)
            .OrderBy(p => p.Id).ToListAsync();
        return preguntas.Select(ADto).ToList();
    }

    [HttpPost]
    [Authorize(Roles = Roles.Personal)]
    public async Task<ActionResult<PreguntaDto>> Crear(PreguntaCrearDto dto)
    {
        if (dto.Tipo == TipoContenido.Refran)
            return BadRequest(new ProblemDetails { Title = "Solo hay preguntas para cuentos y poemas." });
        if (dto.Opciones.Count(o => o.EsCorrecta) != 1)
            return BadRequest(new ProblemDetails { Title = "Marca exactamente una opción como correcta." });
        if (!await ExisteContenido(dto.Tipo, dto.ContenidoId))
            return NotFound(new ProblemDetails { Title = "El cuento o poema no existe." });

        var p = new Pregunta
        {
            Tipo = dto.Tipo,
            ContenidoId = dto.ContenidoId,
            Enunciado = dto.Enunciado.Trim(),
            Opciones = dto.Opciones.Select(o => new PreguntaOpcion { Texto = o.Texto.Trim(), EsCorrecta = o.EsCorrecta }).ToList(),
        };
        db.Preguntas.Add(p);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(Listar), new { tipo = p.Tipo, contenidoId = p.ContenidoId }, ADto(p));
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Personal)]
    public async Task<IActionResult> Eliminar(int id)
    {
        var p = await db.Preguntas.FirstOrDefaultAsync(x => x.Id == id);
        if (p is null) return NotFound();
        db.Preguntas.Remove(p);
        await db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>El estudiante responde y recibe si acertó. La opción correcta solo se revela si falló, para dar retroalimentación.</summary>
    [HttpPost("{id:int}/responder")]
    public async Task<ActionResult<RespuestaResultadoDto>> Responder(int id, ResponderDto dto)
    {
        var p = await db.Preguntas.AsNoTracking().Include(x => x.Opciones).FirstOrDefaultAsync(x => x.Id == id);
        if (p is null || !await ContenidoVisible(p.Tipo, p.ContenidoId)) return NotFound();

        var elegida = p.Opciones.FirstOrDefault(o => o.Id == dto.OpcionId);
        if (elegida is null)
            return BadRequest(new ProblemDetails { Title = "La opción no pertenece a esta pregunta." });

        var correcta = p.Opciones.First(o => o.EsCorrecta);
        return new RespuestaResultadoDto(elegida.EsCorrecta, elegida.EsCorrecta ? null : correcta.Id);
    }

    private PreguntaDto ADto(Pregunta p) =>
        new(p.Id, p.Tipo, p.ContenidoId, p.Enunciado,
            p.Opciones.OrderBy(o => o.Id).Select(o => new OpcionDto(o.Id, o.Texto, EsPersonal ? o.EsCorrecta : null)).ToList());

    private Task<bool> ExisteContenido(TipoContenido tipo, int id) => tipo switch
    {
        TipoContenido.Cuento => db.Cuentos.AnyAsync(c => c.Id == id),
        TipoContenido.Poema => db.Poemas.AnyAsync(c => c.Id == id),
        _ => Task.FromResult(false),
    };

    private async Task<bool> ContenidoVisible(TipoContenido tipo, int id)
    {
        if (EsPersonal) return await ExisteContenido(tipo, id);
        return tipo switch
        {
            TipoContenido.Cuento => await db.Cuentos.AnyAsync(c => c.Id == id && c.Estado == EstadoRevision.Aprobado),
            TipoContenido.Poema => await db.Poemas.AnyAsync(c => c.Id == id && c.Estado == EstadoRevision.Aprobado),
            _ => false,
        };
    }
}
