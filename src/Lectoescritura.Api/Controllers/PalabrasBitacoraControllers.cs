using System.Security.Claims;
using Lectoescritura.Api.Data;
using Lectoescritura.Api.Domain;
using Lectoescritura.Api.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Lectoescritura.Api.Controllers;

/// <summary>Banco de palabras que usan los juegos.</summary>
[ApiController]
[Route("api/palabras")]
[Authorize]
public class PalabrasController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<PalabraDto>>> Listar(Ciclo? ciclo, int? dificultad, int cantidad = 20)
    {
        cantidad = Math.Clamp(cantidad, 1, 100);
        var q = db.Palabras.AsNoTracking().AsQueryable();
        if (ciclo is { } c) q = q.Where(p => p.Ciclo == c);
        if (dificultad is { } d) q = q.Where(p => p.Dificultad == d);
        // El banco es pequeño: se baraja en memoria porque EF no traduce un orden aleatorio a SQL.
        var candidatas = await q.Take(2000).ToListAsync();
        var lista = candidatas.OrderBy(_ => Random.Shared.Next()).Take(cantidad).ToList();
        return lista.Select(p => new PalabraDto(p.Id, p.Texto, p.Silabas, p.Ciclo, p.Dificultad, p.ImagenUrl)).ToList();
    }

    [HttpPost]
    [Authorize(Roles = Roles.Personal)]
    public async Task<ActionResult<PalabraDto>> Crear(PalabraCrearDto dto)
    {
        var texto = dto.Texto.Trim().ToLowerInvariant();
        var silabas = dto.Silabas.Trim().ToLowerInvariant();
        if (silabas.Replace("-", "") != texto)
            return BadRequest(new ProblemDetails { Title = "Las sílabas unidas deben formar la palabra. Ejemplo: ca-sa = casa." });
        if (await db.Palabras.AnyAsync(p => p.Texto == texto && p.Ciclo == dto.Ciclo))
            return Conflict(new ProblemDetails { Title = "La palabra ya existe para ese ciclo." });

        var p = new Palabra { Texto = texto, Silabas = silabas, Ciclo = dto.Ciclo, Dificultad = dto.Dificultad, ImagenUrl = dto.ImagenUrl };
        db.Palabras.Add(p);
        await db.SaveChangesAsync();
        return StatusCode(StatusCodes.Status201Created, new PalabraDto(p.Id, p.Texto, p.Silabas, p.Ciclo, p.Dificultad, p.ImagenUrl));
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Personal)]
    public async Task<IActionResult> Eliminar(int id)
    {
        var p = await db.Palabras.FirstOrDefaultAsync(x => x.Id == id);
        if (p is null) return NotFound();
        db.Palabras.Remove(p);
        await db.SaveChangesAsync();
        return NoContent();
    }
}

/// <summary>Registro de prompts y herramientas de IA usadas para crear contenido.</summary>
[ApiController]
[Route("api/bitacora-ia")]
[Authorize(Roles = Roles.Personal)]
public class BitacoraController(AppDbContext db, UserManager<AppUser> usuarios) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<BitacoraDto>> Registrar(BitacoraCrearDto dto)
    {
        if ((dto.Tipo is null) != (dto.ContenidoId is null))
            return BadRequest(new ProblemDetails { Title = "Indica tipo y id del contenido juntos, o ninguno." });

        var uid = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var r = new RegistroBitacoraIA
        {
            UsuarioId = uid,
            Herramienta = dto.Herramienta.Trim(),
            Prompt = dto.Prompt.Trim(),
            Proposito = dto.Proposito.Trim(),
            Resultado = dto.Resultado?.Trim(),
            Tipo = dto.Tipo,
            ContenidoId = dto.ContenidoId,
            RevisadoPorHumano = dto.RevisadoPorHumano,
        };
        db.Bitacora.Add(r);
        await db.SaveChangesAsync();
        return StatusCode(StatusCodes.Status201Created, ADto(r, User.Identity?.Name ?? ""));
    }

    [HttpGet]
    public async Task<ActionResult<Pagina<BitacoraDto>>> Listar(
        string? herramienta, bool? revisado, int pagina = 1, int tamano = 20)
    {
        pagina = Math.Max(1, pagina);
        tamano = Math.Clamp(tamano, 1, 100);
        var q = db.Bitacora.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(herramienta))
        {
            var h = herramienta.Trim().ToLower();
            q = q.Where(r => r.Herramienta.ToLower().Contains(h));
        }
        if (revisado is { } rv) q = q.Where(r => r.RevisadoPorHumano == rv);

        var total = await q.CountAsync();
        var datos = await q.OrderByDescending(r => r.FechaUtc).Skip((pagina - 1) * tamano).Take(tamano).ToListAsync();
        var ids = datos.Select(r => r.UsuarioId).Distinct().ToList();
        var nombres = await usuarios.Users.AsNoTracking().Where(u => ids.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, u => u.UserName ?? "");
        return new Pagina<BitacoraDto>(datos.Select(r => ADto(r, nombres.GetValueOrDefault(r.UsuarioId, ""))).ToList(), total, pagina, tamano);
    }

    private static BitacoraDto ADto(RegistroBitacoraIA r, string usuario) =>
        new(r.Id, r.UsuarioId, usuario, r.Herramienta, r.Prompt, r.Proposito, r.Resultado, r.Tipo, r.ContenidoId,
            r.RevisadoPorHumano, r.FechaUtc);
}
