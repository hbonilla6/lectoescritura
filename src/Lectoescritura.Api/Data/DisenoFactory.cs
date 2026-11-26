using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Lectoescritura.Api.Data;

/// <summary>
/// Solo para `dotnet ef`: las migraciones se generan contra PostgreSQL, que es la base de producción.
/// SQLite (desarrollo) crea su esquema con EnsureCreated y no usa migraciones.
/// No se conecta a ninguna base al generar migraciones.
/// </summary>
public class DisenoFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        var opciones = new DbContextOptionsBuilder<AppDbContext>()
            .UseNpgsql("Host=localhost;Database=lectoescritura_diseno;Username=diseno;Password=diseno")
            .Options;
        return new AppDbContext(opciones);
    }
}
