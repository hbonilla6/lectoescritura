using Lectoescritura.Api.Domain;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Lectoescritura.Api.Data;

public static class DbInitializer
{
    public static async Task InicializarAsync(IServiceProvider sp, IConfiguration config, ILogger logger)
    {
        var db = sp.GetRequiredService<AppDbContext>();

        // PostgreSQL (producción) usa migraciones; SQLite (desarrollo y pruebas) crea el esquema directamente.
        if (db.Database.IsNpgsql())
        {
            if (config.GetValue("Database:AplicarMigraciones", true))
            {
                logger.LogInformation("Aplicando migraciones de la base de datos…");
                await db.Database.MigrateAsync();
            }
        }
        else if (config.GetValue("Database:AutoCreate", true))
            await db.Database.EnsureCreatedAsync();

        var roles = sp.GetRequiredService<RoleManager<IdentityRole>>();
        foreach (var rol in Roles.Todos)
            if (!await roles.RoleExistsAsync(rol))
                await roles.CreateAsync(new IdentityRole(rol));

        await CrearAdministradorAsync(sp, config, logger);

        if (config.GetValue<bool>("Seed:PalabrasDemo") && !await db.Palabras.AnyAsync())
        {
            db.Palabras.AddRange(PalabrasDemo());
            await db.SaveChangesAsync();
        }
    }

    private static async Task CrearAdministradorAsync(IServiceProvider sp, IConfiguration config, ILogger logger)
    {
        var usuario = config["Admin:Usuario"];
        var password = config["Admin:Password"];
        if (string.IsNullOrWhiteSpace(usuario) || string.IsNullOrWhiteSpace(password))
        {
            logger.LogWarning("Admin:Usuario y Admin:Password no están definidos: no se creó administrador inicial.");
            return;
        }

        var users = sp.GetRequiredService<UserManager<AppUser>>();
        if (await users.FindByNameAsync(usuario) is not null) return;

        var admin = new AppUser { UserName = usuario, NombreCompleto = config["Admin:Nombre"] ?? "Administrador" };
        var r = await users.CreateAsync(admin, password);
        if (!r.Succeeded)
            throw new InvalidOperationException("No se pudo crear el administrador: " + string.Join("; ", r.Errors.Select(e => e.Description)));
        await users.AddToRoleAsync(admin, Roles.Administrador);
        logger.LogInformation("Administrador inicial '{Usuario}' creado.", usuario);
    }

    private static IEnumerable<Palabra> PalabrasDemo()
    {
        (string, string, int)[] primero =
        [
            ("casa", "ca-sa", 1), ("mesa", "me-sa", 1), ("sapo", "sa-po", 1), ("luna", "lu-na", 1),
            ("gato", "ga-to", 1), ("pelota", "pe-lo-ta", 2), ("ventana", "ven-ta-na", 2), ("mariposa", "ma-ri-po-sa", 3),
        ];
        (string, string, int)[] segundo =
        [
            ("escuela", "es-cue-la", 1), ("cuaderno", "cua-der-no", 2), ("biblioteca", "bi-blio-te-ca", 3),
            ("naturaleza", "na-tu-ra-le-za", 3),
        ];
        foreach (var (t, s, d) in primero) yield return new Palabra { Texto = t, Silabas = s, Dificultad = d, Ciclo = Ciclo.Primero };
        foreach (var (t, s, d) in segundo) yield return new Palabra { Texto = t, Silabas = s, Dificultad = d, Ciclo = Ciclo.Segundo };
    }
}
