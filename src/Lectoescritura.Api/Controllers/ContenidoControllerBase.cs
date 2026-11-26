using System.Security.Claims;
using Lectoescritura.Api.Data;
using Lectoescritura.Api.Domain;
using Lectoescritura.Api.Dtos;
using Lectoescritura.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Lectoescritura.Api.Controllers;

/// <summary>
/// Lógica común de cuentos, poemas y refranes: filtros, flujo de revisión y borrado.
/// Los estudiantes solo ven contenido aprobado; el personal ve todo.
/// </summary>
[Authorize]
public abstract class ContenidoControllerBase<T>(AppDbContext db, TipoContenido tipo) : ControllerBase
    where T : Contenido
{
    protected AppDbContext Db => db;
    protected string UsuarioId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;
    protected bool EsPersonal => User.IsInRole(Roles.Administrador) || User.IsInRole(Roles.Docente);
    protected bool EsAdmin => User.IsInRole(Roles.Administrador);

    /// <summary>Aplica visibilidad por rol y filtros comunes (sin paginar).</summary>
    protected IQueryable<T> Filtrar(IQueryable<T> consulta, FiltroContenido f)
    {
        if (!EsPersonal) consulta = consulta.Where(x => x.Estado == EstadoRevision.Aprobado);
        else if (f.Estado is { } estado) consulta = consulta.Where(x => x.Estado == estado);

        if (f.Ciclo is { } ciclo) consulta = consulta.Where(x => x.Ciclo == ciclo);
        if (!string.IsNullOrWhiteSpace(f.Tema))
        {
            var t = f.Tema.Trim().ToLower();
            consulta = consulta.Where(x => x.Tema.ToLower() == t);
        }
        if (!string.IsNullOrWhiteSpace(f.Valor))
        {
            var v = f.Valor.Trim().ToLower();
            consulta = consulta.Where(x => x.Valor.ToLower() == v);
        }
        return consulta;
    }

    /// <summary>Busca por id respetando la visibilidad por rol.</summary>
    protected async Task<T?> Visible(IQueryable<T> consulta, int id)
    {
        var item = await consulta.FirstOrDefaultAsync(x => x.Id == id);
        if (item is null) return null;
        if (!EsPersonal && item.Estado != EstadoRevision.Aprobado) return null;
        return item;
    }

    protected static void Marcar(Contenido c, Ciclo ciclo, string tema, string valor, bool ia)
    {
        c.Ciclo = ciclo;
        c.Tema = tema.Trim();
        c.Valor = valor.Trim();
        c.GeneradoConIA = ia;
        c.ActualizadoEnUtc = DateTime.UtcNow;
    }

    /// <summary>Tras editar, el contenido vuelve a Borrador para que se revise de nuevo.</summary>
    protected static void ReiniciarRevision(Contenido c)
    {
        c.Estado = EstadoRevision.Borrador;
        c.ObservacionRevision = null;
        c.RevisadoPorId = null;
    }

    [HttpPut("{id:int}/estado")]
    [Authorize(Roles = Roles.Personal)]
    public async Task<IActionResult> CambiarEstado(int id, CambiarEstadoDto dto)
    {
        var item = await db.Set<T>().FirstOrDefaultAsync(x => x.Id == id);
        if (item is null) return NotFound();

        var error = EstadoRevisionRules.Validar(
            item.Estado, dto.Estado, dto.Observacion, EsAdmin, item.CreadoPorId == UsuarioId);
        if (error is not null)
            return Conflict(new ProblemDetails { Title = error });

        item.Estado = dto.Estado;
        item.ObservacionRevision = string.IsNullOrWhiteSpace(dto.Observacion) ? null : dto.Observacion.Trim();
        item.RevisadoPorId = dto.Estado is EstadoRevision.Aprobado or EstadoRevision.Rechazado ? UsuarioId : null;
        item.ActualizadoEnUtc = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Personal)]
    public async Task<IActionResult> Eliminar(int id)
    {
        var item = await db.Set<T>().FirstOrDefaultAsync(x => x.Id == id);
        if (item is null) return NotFound();
        if (!EsAdmin && item.CreadoPorId != UsuarioId) return Forbid();

        // Las preguntas apuntan al contenido por tipo + id, sin llave foránea: se borran aquí.
        var preguntas = await db.Preguntas.Where(p => p.Tipo == tipo && p.ContenidoId == id).ToListAsync();
        db.Preguntas.RemoveRange(preguntas);
        db.Set<T>().Remove(item);
        await db.SaveChangesAsync();
        return NoContent();
    }
}
