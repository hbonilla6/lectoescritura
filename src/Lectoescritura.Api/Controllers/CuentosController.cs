using Lectoescritura.Api.Data;
using Lectoescritura.Api.Domain;
using Lectoescritura.Api.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Lectoescritura.Api.Controllers;

[ApiController]
[Route("api/cuentos")]
public class CuentosController(AppDbContext db) : ContenidoControllerBase<Cuento>(db, TipoContenido.Cuento)
{
    [HttpGet]
    public async Task<ActionResult<Pagina<CuentoResumenDto>>> Listar([FromQuery] FiltroContenido f)
    {
        var consulta = Filtrar(Db.Cuentos.AsNoTracking(), f);
        if (!string.IsNullOrWhiteSpace(f.Q))
        {
            var q = f.Q.Trim().ToLower();
            consulta = consulta.Where(c => c.Titulo.ToLower().Contains(q)
                                           || c.Paginas.Any(p => p.Texto.ToLower().Contains(q)));
        }

        var total = await consulta.CountAsync();
        var items = await consulta
            .OrderBy(c => c.Titulo).ThenBy(c => c.Id)
            .Skip((f.Pagina - 1) * f.Tamano).Take(f.Tamano)
            .Select(c => new CuentoResumenDto(c.Id, c.Titulo, c.Ciclo, c.Tema, c.Valor, c.PortadaUrl, c.Estado, c.Paginas.Count))
            .ToListAsync();
        return new Pagina<CuentoResumenDto>(items, total, f.Pagina, f.Tamano);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<CuentoDetalleDto>> Obtener(int id)
    {
        var c = await Visible(Db.Cuentos.AsNoTracking().Include(x => x.Paginas), id);
        return c is null ? NotFound() : Detalle(c);
    }

    [HttpPost]
    [Authorize(Roles = Roles.Personal)]
    public async Task<ActionResult<CuentoDetalleDto>> Crear(CuentoCrearDto dto)
    {
        var error = ValidarPaginas(dto.Paginas);
        if (error is not null) return BadRequest(new ProblemDetails { Title = error });

        var c = new Cuento { CreadoPorId = UsuarioId };
        Aplicar(c, dto);
        Db.Cuentos.Add(c);
        await Db.SaveChangesAsync();
        return CreatedAtAction(nameof(Obtener), new { id = c.Id }, Detalle(c));
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.Personal)]
    public async Task<ActionResult<CuentoDetalleDto>> Actualizar(int id, CuentoCrearDto dto)
    {
        var error = ValidarPaginas(dto.Paginas);
        if (error is not null) return BadRequest(new ProblemDetails { Title = error });

        var c = await Db.Cuentos.Include(x => x.Paginas).FirstOrDefaultAsync(x => x.Id == id);
        if (c is null) return NotFound();

        Db.CuentoPaginas.RemoveRange(c.Paginas);
        c.Paginas = [];
        Aplicar(c, dto);
        ReiniciarRevision(c);
        await Db.SaveChangesAsync();
        return Detalle(c);
    }

    internal static string? ValidarPaginas(List<CuentoPaginaDto> paginas) =>
        paginas.Select(p => p.Orden).Distinct().Count() != paginas.Count
            ? "Hay páginas con el mismo número de orden."
            : null;

    internal static void Aplicar(Cuento c, CuentoCrearDto dto)
    {
        Marcar(c, dto.Ciclo, dto.Tema, dto.Valor, dto.GeneradoConIA);
        c.Titulo = dto.Titulo.Trim();
        c.PortadaUrl = dto.PortadaUrl;
        foreach (var p in dto.Paginas.OrderBy(p => p.Orden))
            c.Paginas.Add(new CuentoPagina { Orden = p.Orden, Texto = p.Texto.Trim(), IlustracionUrl = p.IlustracionUrl });
    }

    private static CuentoDetalleDto Detalle(Cuento c) =>
        new(c.Id, c.Titulo, c.Ciclo, c.Tema, c.Valor, c.PortadaUrl, c.Estado, c.ObservacionRevision, c.GeneradoConIA,
            c.Paginas.OrderBy(p => p.Orden).Select(p => new CuentoPaginaDto(p.Orden, p.Texto, p.IlustracionUrl)).ToList());
}
