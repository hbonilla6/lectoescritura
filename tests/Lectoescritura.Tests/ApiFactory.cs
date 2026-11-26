using Microsoft.EntityFrameworkCore;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Lectoescritura.Api.Dtos;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Lectoescritura.Tests;

public class ApiFactory : WebApplicationFactory<Program>
{
    private readonly string _db = Path.Combine(Path.GetTempPath(), $"lecto-test-{Guid.NewGuid():N}.db");

    /// <summary>
    /// Si TEST_PG_CONNECTION está definida (p. ej. "Host=127.0.0.1;Port=5433;Username=lecto;Password=...;"),
    /// las pruebas corren contra PostgreSQL en una base temporal en lugar de SQLite.
    /// </summary>
    private static readonly string? PgBase = Environment.GetEnvironmentVariable("TEST_PG_CONNECTION");
    private readonly string _pgDb = $"lecto_test_{Guid.NewGuid():N}";
    public const string AdminPass = "Admin-Test-2026";

    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
    };

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        // UseSetting llega a la configuración antes de que Program lea Jwt y la base de datos.
        var ajustes = new Dictionary<string, string>
        {
            ["ConnectionStrings:Default"] = PgBase is null ? $"Data Source={_db}" : $"{PgBase.TrimEnd(';')};Database={_pgDb}",
            ["Database:Provider"] = PgBase is null ? "Sqlite" : "Postgres",
            ["Jwt:Key"] = "clave-de-pruebas-con-mas-de-treinta-y-dos-caracteres",
            ["Admin:Usuario"] = "admin",
            ["Admin:Password"] = AdminPass,
            ["Auth:RegistroPublicoEstudiantes"] = "true",
            ["RateLimit:AuthPorMinuto"] = "10000",
        };
        foreach (var (k, v) in ajustes) builder.UseSetting(k, v);
    }

    public HttpClient ClienteAnonimo() => CreateClient();

    public async Task<HttpClient> Login(string usuario, string password)
    {
        var c = CreateClient();
        var r = await c.PostAsJsonAsync("/api/auth/login", new LoginDto(usuario, password), Json);
        r.EnsureSuccessStatusCode();
        var dto = (await r.Content.ReadFromJsonAsync<LoginRespuestaDto>(Json))!;
        c.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", dto.Token);
        return c;
    }

    public async Task<HttpClient> CrearYEntrar(HttpClient admin, string usuario, string rol, string? grado = null)
    {
        var r = await admin.PostAsJsonAsync("/api/usuarios",
            new CrearUsuarioDto(usuario, "Clave-12345", "Nombre " + usuario, rol, grado, null), Json);
        r.EnsureSuccessStatusCode();
        return await Login(usuario, "Clave-12345");
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (PgBase is not null)
        {
            try
            {
                var o = new Microsoft.EntityFrameworkCore.DbContextOptionsBuilder<Lectoescritura.Api.Data.AppDbContext>()
                    .UseNpgsql($"{PgBase.TrimEnd(';')};Database={_pgDb}").Options;
                using var db = new Lectoescritura.Api.Data.AppDbContext(o);
                db.Database.EnsureDeleted();
            }
            catch { /* limpieza best-effort */ }
        }
        foreach (var f in new[] { _db, _db + "-shm", _db + "-wal" })
            try { File.Delete(f); } catch { /* limpieza best-effort */ }
    }
}
