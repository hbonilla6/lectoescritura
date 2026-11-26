using Lectoescritura.Api.Data;
using Npgsql;

namespace Lectoescritura.Tests;

public class ConexionPostgresTests
{
    [Fact]
    public void Convierte_la_url_de_la_plataforma()
    {
        var b = new NpgsqlConnectionStringBuilder(ConexionPostgres.Normalizar("postgresql://usuario:clave@db.ejemplo.com:5433/lecto"));
        Assert.Equal("db.ejemplo.com", b.Host);
        Assert.Equal(5433, b.Port);
        Assert.Equal("lecto", b.Database);
        Assert.Equal("usuario", b.Username);
        Assert.Equal("clave", b.Password);
    }

    [Fact]
    public void Usa_el_puerto_5432_si_la_url_no_lo_indica_y_acepta_postgres_corto()
    {
        var b = new NpgsqlConnectionStringBuilder(ConexionPostgres.Normalizar("postgres://u:p@host/base"));
        Assert.Equal(5432, b.Port);
        Assert.Equal("base", b.Database);
    }

    [Fact]
    public void Decodifica_caracteres_especiales_de_la_clave()
    {
        var b = new NpgsqlConnectionStringBuilder(ConexionPostgres.Normalizar("postgresql://u:p%40ss%2Fw%3Ard@host/base"));
        Assert.Equal("p@ss/w:rd", b.Password);
    }

    [Fact]
    public void Respeta_sslmode_de_la_url()
    {
        var b = new NpgsqlConnectionStringBuilder(ConexionPostgres.Normalizar("postgresql://u:p@host/base?sslmode=require"));
        Assert.Equal(SslMode.Require, b.SslMode);
    }

    [Fact]
    public void Deja_igual_una_cadena_en_formato_npgsql()
    {
        const string c = "Host=localhost;Database=x;Username=u;Password=p";
        Assert.Equal(c, ConexionPostgres.Normalizar(c));
    }
}
