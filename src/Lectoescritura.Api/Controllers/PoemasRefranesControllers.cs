using Lectoescritura.Api.Data;
using Lectoescritura.Api.Domain;
using Lectoescritura.Api.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Lectoescritura.Api.Controllers;

[ApiController]
[Route("api/poemas")]
public class PoemasController(AppDbContext db) : ContenidoControllerBase<Poema>(db, TipoContenido.Poema)
{
    [HttpGet]
    public async Task<ActionResult<Pagina<PoemaDto>>> Listar([FromQuery] FiltroContenido f)
    {
        var consulta = Filtrar(Db.Poemas.AsNoTracking(), f);
        if (!string.IsNullOrWhiteSpace(f.Q))
        {
            var q = f.Q.Trim().ToLower();
            consulta = consulta.Where(p => p.Titulo.ToLower().Contains(q) || p.Texto.ToLower().Contains(q));
        }
        var total = await consulta.CountAsync();
        var datos = await consulta.OrderBy(p => p.Titulo).ThenBy(p => p.Id)
            .Skip((f.Pagina - 1) * f.Tamano).Take(f.Tamano).ToListAsync();
        return new Pagina<PoemaDto>(datos.Select(Dto).ToList(), total, f.Pagina, f.Tamano);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<PoemaDto>> Obtener(int id)
    {
        var p = await Visible(Db.Poemas.AsNoTracking(), id);
        return p is null ? NotFound() : Dto(p);
    }

    [HttpPost]
    [Authorize(Roles = Roles.Personal)]
    public async Task<ActionResult<PoemaDto>> Crear(PoemaCrearDto dto)
    {
        var p = new Poema { CreadoPorId = UsuarioId };
        Aplicar(p, dto);
        Db.Poemas.Add(p);
        await Db.SaveChangesAsync();
        return CreatedAtAction(nameof(Obtener), new { id = p.Id }, Dto(p));
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.Personal)]
    public async Task<ActionResult<PoemaDto>> Actualizar(int id, PoemaCrearDto dto)
    {
        var p = await Db.Poemas.FirstOrDefaultAsync(x => x.Id == id);
        if (p is null) return NotFound();
        Aplicar(p, dto);
        ReiniciarRevision(p);
        await Db.SaveChangesAsync();
        return Dto(p);
    }

    internal static void Aplicar(Poema p, PoemaCrearDto dto)
    {
        Marcar(p, dto.Ciclo, dto.Tema, dto.Valor, dto.GeneradoConIA);
        p.Titulo = dto.Titulo.Trim();
        p.Autor = dto.Autor.Trim();
        p.Texto = dto.Texto.Trim();
    }

    private static PoemaDto Dto(Poema p) =>
        new(p.Id, p.Titulo, p.Autor, p.Texto, p.Ciclo, p.Tema, p.Valor, p.Estado, p.ObservacionRevision, p.GeneradoConIA);
}

[ApiController]
[Route("api/refranes")]
public class RefranesController(AppDbContext db) : ContenidoControllerBase<Refran>(db, TipoContenido.Refran)
{
    [HttpGet]
    public async Task<ActionResult<Pagina<RefranDto>>> Listar([FromQuery] FiltroContenido f)
    {
        var consulta = Filtrar(Db.Refranes.AsNoTracking(), f);
        if (!string.IsNullOrWhiteSpace(f.Q))
        {
            var q = f.Q.Trim().ToLower();
            consulta = consulta.Where(r => r.Texto.ToLower().Contains(q) || r.Significado.ToLower().Contains(q));
        }
        var total = await consulta.CountAsync();
        var datos = await consulta.OrderBy(r => r.Texto).ThenBy(r => r.Id)
            .Skip((f.Pagina - 1) * f.Tamano).Take(f.Tamano).ToListAsync();
        return new Pagina<RefranDto>(datos.Select(Dto).ToList(), total, f.Pagina, f.Tamano);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<RefranDto>> Obtener(int id)
    {
        var r = await Visible(Db.Refranes.AsNoTracking(), id);
        return r is null ? NotFound() : Dto(r);
    }

    [HttpPost]
    [Authorize(Roles = Roles.Personal)]
    public async Task<ActionResult<RefranDto>> Crear(RefranCrearDto dto)
    {
        var r = new Refran { CreadoPorId = UsuarioId };
        Aplicar(r, dto);
        Db.Refranes.Add(r);
        await Db.SaveChangesAsync();
        return CreatedAtAction(nameof(Obtener), new { id = r.Id }, Dto(r));
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.Personal)]
    public async Task<ActionResult<RefranDto>> Actualizar(int id, RefranCrearDto dto)
    {
        var r = await Db.Refranes.FirstOrDefaultAsync(x => x.Id == id);
        if (r is null) return NotFound();
        Aplicar(r, dto);
        ReiniciarRevision(r);
        await Db.SaveChangesAsync();
        return Dto(r);
    }

    internal static void Aplicar(Refran r, RefranCrearDto dto)
    {
        Marcar(r, dto.Ciclo, dto.Tema, dto.Valor, dto.GeneradoConIA);
        r.Texto = dto.Texto.Trim();
        r.Significado = dto.Significado.Trim();
        r.Ejemplo = dto.Ejemplo.Trim();
    }

    private static RefranDto Dto(Refran r) =>
        new(r.Id, r.Texto, r.Significado, r.Ejemplo, r.Ciclo, r.Tema, r.Valor, r.Estado, r.ObservacionRevision, r.GeneradoConIA);
}
