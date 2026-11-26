using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using System.Security.Claims;
using Lectoescritura.Api.Data;
using Lectoescritura.Api.Domain;
using Lectoescritura.Api.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace Lectoescritura.Api.Controllers;

/// <summary>
/// Carga de varios cuentos, poemas o refranes en una sola petición.
/// Cada elemento se valida por separado: los válidos se importan como Borrador y los
/// inválidos se devuelven con su número de fila. Nada se publica sin revisión.
/// </summary>
[ApiController]
[Route("api/carga-masiva")]
[Authorize(Roles = Roles.Personal)]
public class CargaMasivaController(AppDbContext db, IOptions<Microsoft.AspNetCore.Mvc.JsonOptions> json) : ControllerBase
{
    private const int MaximoPorCarga = 200;
    private string UsuarioId => User.FindFirstValue(ClaimTypes.NameIdentifier)!;

    [HttpPost("cuentos")]
    public Task<ActionResult<ResultadoCargaDto>> Cuentos(List<JsonElement> items) =>
        Importar<CuentoCrearDto>(items, dto =>
        {
            var errores = Validar(dto);
            if (dto.Paginas is { Count: > 0 })
            {
                for (var i = 0; i < dto.Paginas.Count; i++)
                    errores.AddRange(Validar(dto.Paginas[i]).Select(e => $"Página {i + 1}: {e}"));
                if (CuentosController.ValidarPaginas(dto.Paginas) is { } e2) errores.Add(e2);
            }
            if (errores.Count > 0) return errores;
            var c = new Cuento { CreadoPorId = UsuarioId };
            CuentosController.Aplicar(c, dto);
            db.Cuentos.Add(c);
            return errores;
        });

    [HttpPost("poemas")]
    public Task<ActionResult<ResultadoCargaDto>> Poemas(List<JsonElement> items) =>
        Importar<PoemaCrearDto>(items, dto =>
        {
            var errores = Validar(dto);
            if (errores.Count > 0) return errores;
            var p = new Poema { CreadoPorId = UsuarioId };
            PoemasController.Aplicar(p, dto);
            db.Poemas.Add(p);
            return errores;
        });

    [HttpPost("refranes")]
    public Task<ActionResult<ResultadoCargaDto>> Refranes(List<JsonElement> items) =>
        Importar<RefranCrearDto>(items, dto =>
        {
            var errores = Validar(dto);
            if (errores.Count > 0) return errores;
            var r = new Refran { CreadoPorId = UsuarioId };
            RefranesController.Aplicar(r, dto);
            db.Refranes.Add(r);
            return errores;
        });

    /// <summary>Ejemplo del formato de carga para los refranes. Los cuentos y poemas siguen el mismo esquema que sus endpoints de creación.</summary>
    [HttpGet("plantilla/refranes")]
    public ActionResult<List<RefranCrearDto>> PlantillaRefranes() =>
        new List<RefranCrearDto>
        {
            new("Más vale tarde que nunca", "Es mejor hacer algo aunque sea tarde que no hacerlo.",
                "Llegué tarde a la clase, pero más vale tarde que nunca.", Ciclo.Primero, "Responsabilidad", "Perseverancia", false),
        };

    private async Task<ActionResult<ResultadoCargaDto>> Importar<TDto>(List<JsonElement>? items, Func<TDto, List<string>> procesar)
        where TDto : class
    {
        if (items is null || items.Count == 0)
            return BadRequest(new ProblemDetails { Title = "Envía al menos un elemento." });
        if (items.Count > MaximoPorCarga)
            return BadRequest(new ProblemDetails { Title = $"Máximo {MaximoPorCarga} elementos por carga." });

        var errores = new List<ErrorCargaDto>();
        var importados = 0;
        for (var i = 0; i < items.Count; i++)
        {
            var fila = i + 1;
            TDto? dto;
            try { dto = items[i].Deserialize<TDto>(json.Value.JsonSerializerOptions); }
            catch (JsonException e)
            {
                errores.Add(new ErrorCargaDto(fila, [$"Formato no válido: {e.Message}"]));
                continue;
            }
            if (dto is null)
            {
                errores.Add(new ErrorCargaDto(fila, ["El elemento está vacío."]));
                continue;
            }
            var e2 = procesar(dto);
            if (e2.Count > 0) errores.Add(new ErrorCargaDto(fila, e2.ToArray()));
            else importados++;
        }
        // Un solo guardado: si falla la base de datos no queda una importación a medias.
        if (importados > 0) await db.SaveChangesAsync();
        return new ResultadoCargaDto(items.Count, importados, errores);
    }

    /// <summary>
    /// Valida un DTO tipo record. Los atributos viven en los parámetros del constructor
    /// (así los lee MVC), por eso se leen de ahí y no de las propiedades.
    /// </summary>
    private static List<string> Validar(object dto)
    {
        var errores = new List<string>();
        var tipo = dto.GetType();
        var ctor = tipo.GetConstructors().OrderByDescending(c => c.GetParameters().Length).First();
        foreach (var parametro in ctor.GetParameters())
        {
            var atributos = parametro.GetCustomAttributes(typeof(ValidationAttribute), true).Cast<ValidationAttribute>().ToArray();
            if (atributos.Length == 0) continue;
            var valor = tipo.GetProperty(parametro.Name!)!.GetValue(dto);
            var resultados = new List<ValidationResult>();
            var ctx = new ValidationContext(dto) { MemberName = parametro.Name, DisplayName = parametro.Name! };
            if (!Validator.TryValidateValue(valor!, ctx, resultados, atributos))
                errores.AddRange(resultados.Select(r => r.ErrorMessage ?? $"{parametro.Name}: valor no válido."));
        }
        return errores;
    }
}
