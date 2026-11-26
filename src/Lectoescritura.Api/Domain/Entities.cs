using Microsoft.AspNetCore.Identity;

namespace Lectoescritura.Api.Domain;

/// <summary>Primer ciclo = 1° a 3°, segundo ciclo = 4° a 6°.</summary>
public enum Ciclo { Primero = 1, Segundo = 2 }

public enum EstadoRevision { Borrador, EnRevision, Aprobado, Rechazado }

public enum TipoContenido { Cuento, Poema, Refran }

public enum TipoJuego { Silabas, Memoria, SopaDeLetras, CompletarRefranes, EscrituraGuiada }

public static class Roles
{
    public const string Administrador = "Administrador";
    public const string Docente = "Docente";
    public const string Estudiante = "Estudiante";
    public const string Personal = Administrador + "," + Docente;
    public static readonly string[] Todos = [Administrador, Docente, Estudiante];
}

public class AppUser : IdentityUser
{
    public string NombreCompleto { get; set; } = "";
    /// <summary>Grado del estudiante, por ejemplo "3°". Vacío para personal.</summary>
    public string? Grado { get; set; }
    public string? Seccion { get; set; }
    public bool Activo { get; set; } = true;
    public DateTime CreadoEnUtc { get; set; } = DateTime.UtcNow;
}

/// <summary>Campos comunes a cuentos, poemas y refranes. No es una tabla.</summary>
public abstract class Contenido
{
    public int Id { get; set; }
    public Ciclo Ciclo { get; set; }
    public string Tema { get; set; } = "";
    public string Valor { get; set; } = "";
    public EstadoRevision Estado { get; set; } = EstadoRevision.Borrador;
    public string? ObservacionRevision { get; set; }
    /// <summary>Indica que el borrador se creó con apoyo de IA (ver bitácora).</summary>
    public bool GeneradoConIA { get; set; }
    public string CreadoPorId { get; set; } = "";
    public string? RevisadoPorId { get; set; }
    public DateTime CreadoEnUtc { get; set; } = DateTime.UtcNow;
    public DateTime ActualizadoEnUtc { get; set; } = DateTime.UtcNow;
}

public class Cuento : Contenido
{
    public string Titulo { get; set; } = "";
    public string? PortadaUrl { get; set; }
    public List<CuentoPagina> Paginas { get; set; } = [];
}

public class CuentoPagina
{
    public int Id { get; set; }
    public int CuentoId { get; set; }
    public int Orden { get; set; }
    public string Texto { get; set; } = "";
    public string? IlustracionUrl { get; set; }
}

public class Poema : Contenido
{
    public string Titulo { get; set; } = "";
    public string Autor { get; set; } = "";
    public string Texto { get; set; } = "";
}

public class Refran : Contenido
{
    public string Texto { get; set; } = "";
    public string Significado { get; set; } = "";
    public string Ejemplo { get; set; } = "";
}

public class Pregunta
{
    public int Id { get; set; }
    /// <summary>Solo Cuento o Poema.</summary>
    public TipoContenido Tipo { get; set; }
    public int ContenidoId { get; set; }
    public string Enunciado { get; set; } = "";
    public List<PreguntaOpcion> Opciones { get; set; } = [];
}

public class PreguntaOpcion
{
    public int Id { get; set; }
    public int PreguntaId { get; set; }
    public string Texto { get; set; } = "";
    public bool EsCorrecta { get; set; }
}

/// <summary>Banco de palabras para los juegos.</summary>
public class Palabra
{
    public int Id { get; set; }
    public string Texto { get; set; } = "";
    /// <summary>Sílabas separadas por guion, por ejemplo "ca-sa".</summary>
    public string Silabas { get; set; } = "";
    public Ciclo Ciclo { get; set; }
    /// <summary>1 = fácil, 2 = medio, 3 = difícil.</summary>
    public int Dificultad { get; set; } = 1;
    public string? ImagenUrl { get; set; }
}

public class LecturaCompletada
{
    public int Id { get; set; }
    public string UsuarioId { get; set; } = "";
    public TipoContenido Tipo { get; set; }
    public int ContenidoId { get; set; }
    public DateTime FechaUtc { get; set; } = DateTime.UtcNow;
}

public class PuntajeJuego
{
    public int Id { get; set; }
    public string UsuarioId { get; set; } = "";
    public TipoJuego Juego { get; set; }
    public int Nivel { get; set; } = 1;
    public int Puntaje { get; set; }
    public DateTime FechaUtc { get; set; } = DateTime.UtcNow;
}

public class RegistroBitacoraIA
{
    public int Id { get; set; }
    public string UsuarioId { get; set; } = "";
    public string Herramienta { get; set; } = "";
    public string Prompt { get; set; } = "";
    public string Proposito { get; set; } = "";
    public string? Resultado { get; set; }
    public TipoContenido? Tipo { get; set; }
    public int? ContenidoId { get; set; }
    public bool RevisadoPorHumano { get; set; }
    public DateTime FechaUtc { get; set; } = DateTime.UtcNow;
}
