using Lectoescritura.Api.Domain;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Lectoescritura.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : IdentityDbContext<AppUser>(options)
{
    public DbSet<Cuento> Cuentos => Set<Cuento>();
    public DbSet<CuentoPagina> CuentoPaginas => Set<CuentoPagina>();
    public DbSet<Poema> Poemas => Set<Poema>();
    public DbSet<Refran> Refranes => Set<Refran>();
    public DbSet<Pregunta> Preguntas => Set<Pregunta>();
    public DbSet<PreguntaOpcion> PreguntaOpciones => Set<PreguntaOpcion>();
    public DbSet<Palabra> Palabras => Set<Palabra>();
    public DbSet<LecturaCompletada> Lecturas => Set<LecturaCompletada>();
    public DbSet<PuntajeJuego> Puntajes => Set<PuntajeJuego>();
    public DbSet<RegistroBitacoraIA> Bitacora => Set<RegistroBitacoraIA>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);
        b.Ignore<Contenido>();

        b.Entity<AppUser>(e =>
        {
            e.Property(x => x.NombreCompleto).HasMaxLength(150);
            e.Property(x => x.Grado).HasMaxLength(20);
            e.Property(x => x.Seccion).HasMaxLength(20);
        });

        ConfigurarContenido(b.Entity<Cuento>());
        ConfigurarContenido(b.Entity<Poema>());
        ConfigurarContenido(b.Entity<Refran>());

        b.Entity<Cuento>(e =>
        {
            e.Property(x => x.Titulo).HasMaxLength(200);
            e.Property(x => x.PortadaUrl).HasMaxLength(500);
            e.HasMany(x => x.Paginas).WithOne().HasForeignKey(p => p.CuentoId).OnDelete(DeleteBehavior.Cascade);
        });
        b.Entity<CuentoPagina>(e =>
        {
            e.Property(x => x.Texto).HasMaxLength(4000);
            e.Property(x => x.IlustracionUrl).HasMaxLength(500);
            e.HasIndex(x => new { x.CuentoId, x.Orden }).IsUnique();
        });
        b.Entity<Poema>(e =>
        {
            e.Property(x => x.Titulo).HasMaxLength(200);
            e.Property(x => x.Autor).HasMaxLength(150);
            e.Property(x => x.Texto).HasMaxLength(4000);
        });
        b.Entity<Refran>(e =>
        {
            e.Property(x => x.Texto).HasMaxLength(300);
            e.Property(x => x.Significado).HasMaxLength(1000);
            e.Property(x => x.Ejemplo).HasMaxLength(1000);
        });

        b.Entity<Pregunta>(e =>
        {
            e.Property(x => x.Tipo).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Enunciado).HasMaxLength(500);
            e.HasIndex(x => new { x.Tipo, x.ContenidoId });
            e.HasMany(x => x.Opciones).WithOne().HasForeignKey(o => o.PreguntaId).OnDelete(DeleteBehavior.Cascade);
        });
        b.Entity<PreguntaOpcion>().Property(x => x.Texto).HasMaxLength(300);

        b.Entity<Palabra>(e =>
        {
            e.Property(x => x.Texto).HasMaxLength(60);
            e.Property(x => x.Silabas).HasMaxLength(100);
            e.Property(x => x.ImagenUrl).HasMaxLength(500);
            e.Property(x => x.Ciclo).HasConversion<string>().HasMaxLength(20);
            e.HasIndex(x => new { x.Texto, x.Ciclo }).IsUnique();
        });

        b.Entity<LecturaCompletada>(e =>
        {
            e.Property(x => x.Tipo).HasConversion<string>().HasMaxLength(20);
            e.HasIndex(x => new { x.UsuarioId, x.Tipo, x.ContenidoId }).IsUnique();
            e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.UsuarioId).OnDelete(DeleteBehavior.Cascade);
        });
        b.Entity<PuntajeJuego>(e =>
        {
            e.Property(x => x.Juego).HasConversion<string>().HasMaxLength(30);
            e.HasIndex(x => new { x.UsuarioId, x.Juego });
            e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.UsuarioId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<RegistroBitacoraIA>(e =>
        {
            e.Property(x => x.Herramienta).HasMaxLength(100);
            e.Property(x => x.Prompt).HasMaxLength(8000);
            e.Property(x => x.Proposito).HasMaxLength(300);
            e.Property(x => x.Resultado).HasMaxLength(2000);
            e.Property(x => x.Tipo).HasConversion<string>().HasMaxLength(20);
        });
    }

    private static void ConfigurarContenido<T>(Microsoft.EntityFrameworkCore.Metadata.Builders.EntityTypeBuilder<T> e)
        where T : Contenido
    {
        e.Property(x => x.Ciclo).HasConversion<string>().HasMaxLength(20);
        e.Property(x => x.Estado).HasConversion<string>().HasMaxLength(20);
        e.Property(x => x.Tema).HasMaxLength(80);
        e.Property(x => x.Valor).HasMaxLength(80);
        e.Property(x => x.ObservacionRevision).HasMaxLength(1000);
        e.HasIndex(x => new { x.Estado, x.Ciclo });
        e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.CreadoPorId).OnDelete(DeleteBehavior.Restrict);
    }
}
