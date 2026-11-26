using Npgsql;

namespace Lectoescritura.Api.Data;

/// <summary>
/// Las plataformas en la nube (Render, Railway, Heroku) entregan la base de datos como una URL
/// "postgresql://usuario:clave@host:5432/base". Npgsql espera "Host=...;Database=...", así que se convierte.
/// Si ya viene en formato Npgsql se devuelve tal cual.
/// </summary>
public static class ConexionPostgres
{
    public static string Normalizar(string conexion)
    {
        var c = conexion.Trim();
        if (!c.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase) &&
            !c.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
            return c;

        var uri = new Uri(c);
        var partes = uri.UserInfo.Split(':', 2);
        var b = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.IsDefaultPort || uri.Port <= 0 ? 5432 : uri.Port,
            Database = Uri.UnescapeDataString(uri.AbsolutePath.TrimStart('/')),
            Username = Uri.UnescapeDataString(partes[0]),
            Password = partes.Length > 1 ? Uri.UnescapeDataString(partes[1]) : null,
        };
        foreach (var par in uri.Query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
        {
            var kv = par.Split('=', 2);
            if (kv[0].Equals("sslmode", StringComparison.OrdinalIgnoreCase) && kv.Length == 2 &&
                Enum.TryParse<SslMode>(kv[1].Replace("-", ""), ignoreCase: true, out var modo))
                b.SslMode = modo;
        }
        return b.ConnectionString;
    }
}
