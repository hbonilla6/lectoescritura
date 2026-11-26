using System.ComponentModel.DataAnnotations;
using Lectoescritura.Api.Domain;

namespace Lectoescritura.Api.Dtos;

// ---------- Autenticación y usuarios ----------

public record LoginDto(
    [Required] string Usuario,
    [Required] string Password);

public record UsuarioInfoDto(string Id, string Usuario, string NombreCompleto, string? Grado, string? Seccion, string[] Roles);

public record LoginRespuestaDto(string Token, DateTime ExpiraUtc, UsuarioInfoDto Usuario);

public record RegistroEstudianteDto(
    [Required, StringLength(40, MinimumLength = 3), RegularExpression(@"^[A-Za-z0-9._-]+$",
        ErrorMessage = "Solo letras sin tilde, números, punto, guion y guion bajo.")] string Usuario,
    [Required, StringLength(100, MinimumLength = 8)] string Password,
    [Required, StringLength(150, MinimumLength = 2)] string NombreCompleto,
    [Required, StringLength(20)] string Grado,
    [StringLength(20)] string? Seccion);

public record CrearUsuarioDto(
    [Required, StringLength(40, MinimumLength = 3), RegularExpression(@"^[A-Za-z0-9._-]+$",
        ErrorMessage = "Solo letras sin tilde, números, punto, guion y guion bajo.")] string Usuario,
    [Required, StringLength(100, MinimumLength = 8)] string Password,
    [Required, StringLength(150, MinimumLength = 2)] string NombreCompleto,
    [Required] string Rol,
    [StringLength(20)] string? Grado,
    [StringLength(20)] string? Seccion);

public record CambiarPasswordDto(
    [Required] string PasswordActual,
    [Required, StringLength(100, MinimumLength = 8)] string PasswordNueva);

public record RestablecerPasswordDto([Required, StringLength(100, MinimumLength = 8)] string PasswordNueva);

public record UsuarioListaDto(string Id, string Usuario, string NombreCompleto, string? Grado, string? Seccion, bool Activo, string[] Roles);

// ---------- Paginación ----------

public record Pagina<T>(IReadOnlyList<T> Items, int Total, int PaginaActual, int Tamano);

public class FiltroContenido
{
    public Ciclo? Ciclo { get; set; }
    public string? Tema { get; set; }
    public string? Valor { get; set; }
    /// <summary>Búsqueda por texto en título o contenido.</summary>
    public string? Q { get; set; }
    /// <summary>Solo personal. Los estudiantes siempre ven contenido aprobado.</summary>
    public EstadoRevision? Estado { get; set; }
    [Range(1, 10000)] public int Pagina { get; set; } = 1;
    [Range(1, 50)] public int Tamano { get; set; } = 20;
}

public record CambiarEstadoDto(
    EstadoRevision Estado,
    [StringLength(1000)] string? Observacion);

// ---------- Cuentos ----------

public record CuentoPaginaDto(
    [Range(1, 500)] int Orden,
    [Required, StringLength(4000, MinimumLength = 1)] string Texto,
    [Url, StringLength(500)] string? IlustracionUrl);

public record CuentoCrearDto(
    [Required, StringLength(200, MinimumLength = 2)] string Titulo,
    Ciclo Ciclo,
    [Required, StringLength(80)] string Tema,
    [Required, StringLength(80)] string Valor,
    [Url, StringLength(500)] string? PortadaUrl,
    bool GeneradoConIA,
    [Required, MinLength(1), MaxLength(100)] List<CuentoPaginaDto> Paginas);

public record CuentoResumenDto(
    int Id, string Titulo, Ciclo Ciclo, string Tema, string Valor, string? PortadaUrl,
    EstadoRevision Estado, int NumeroPaginas);

public record CuentoDetalleDto(
    int Id, string Titulo, Ciclo Ciclo, string Tema, string Valor, string? PortadaUrl,
    EstadoRevision Estado, string? ObservacionRevision, bool GeneradoConIA,
    IReadOnlyList<CuentoPaginaDto> Paginas);

// ---------- Poemas ----------

public record PoemaCrearDto(
    [Required, StringLength(200, MinimumLength = 2)] string Titulo,
    [Required, StringLength(150)] string Autor,
    [Required, StringLength(4000, MinimumLength = 1)] string Texto,
    Ciclo Ciclo,
    [Required, StringLength(80)] string Tema,
    [Required, StringLength(80)] string Valor,
    bool GeneradoConIA);

public record PoemaDto(
    int Id, string Titulo, string Autor, string Texto, Ciclo Ciclo, string Tema, string Valor,
    EstadoRevision Estado, string? ObservacionRevision, bool GeneradoConIA);

// ---------- Refranes ----------

public record RefranCrearDto(
    [Required, StringLength(300, MinimumLength = 3)] string Texto,
    [Required, StringLength(1000, MinimumLength = 3)] string Significado,
    [Required, StringLength(1000, MinimumLength = 3)] string Ejemplo,
    Ciclo Ciclo,
    [Required, StringLength(80)] string Tema,
    [Required, StringLength(80)] string Valor,
    bool GeneradoConIA);

public record RefranDto(
    int Id, string Texto, string Significado, string Ejemplo, Ciclo Ciclo, string Tema, string Valor,
    EstadoRevision Estado, string? ObservacionRevision, bool GeneradoConIA);

// ---------- Preguntas ----------

public record OpcionCrearDto(
    [Required, StringLength(300, MinimumLength = 1)] string Texto,
    bool EsCorrecta);

public record PreguntaCrearDto(
    TipoContenido Tipo,
    [Range(1, int.MaxValue)] int ContenidoId,
    [Required, StringLength(500, MinimumLength = 3)] string Enunciado,
    [Required, MinLength(2), MaxLength(6)] List<OpcionCrearDto> Opciones);

/// <summary>EsCorrecta es null para estudiantes: no ven la clave.</summary>
public record OpcionDto(int Id, string Texto, bool? EsCorrecta);

public record PreguntaDto(int Id, TipoContenido Tipo, int ContenidoId, string Enunciado, IReadOnlyList<OpcionDto> Opciones);

public record ResponderDto([Range(1, int.MaxValue)] int OpcionId);

public record RespuestaResultadoDto(bool Correcta, int? OpcionCorrectaId);

// ---------- Palabras ----------

public record PalabraCrearDto(
    [Required, StringLength(60, MinimumLength = 1)] string Texto,
    [Required, StringLength(100), RegularExpression(@"^[^\s-]+(-[^\s-]+)*$",
        ErrorMessage = "Sílabas separadas por guion, sin espacios. Ejemplo: ca-sa")] string Silabas,
    Ciclo Ciclo,
    [Range(1, 3)] int Dificultad,
    [Url, StringLength(500)] string? ImagenUrl);

public record PalabraDto(int Id, string Texto, string Silabas, Ciclo Ciclo, int Dificultad, string? ImagenUrl);

// ---------- Progreso ----------

public record LecturaCompletadaDto(TipoContenido Tipo, [Range(1, int.MaxValue)] int ContenidoId);

public record LecturaItemDto(TipoContenido Tipo, int ContenidoId);

public record PuntajeCrearDto(
    TipoJuego Juego,
    [Range(1, 10)] int Nivel,
    [Range(0, 100000)] int Puntaje);

public record ResumenProgresoDto(
    int LecturasCompletadas,
    int CuentosLeidos, int PoemasLeidos, int RefranesLeidos,
    IReadOnlyList<ResumenJuegoDto> Juegos);

public record ResumenJuegoDto(TipoJuego Juego, int Partidas, int MejorPuntaje, double Promedio);

public record ReporteEstudianteDto(
    string UsuarioId, string Usuario, string NombreCompleto, string? Grado, string? Seccion,
    int LecturasCompletadas, int PartidasJugadas, int PuntajeTotal, DateTime? UltimaActividadUtc);

// ---------- Bitácora de IA ----------

public record BitacoraCrearDto(
    [Required, StringLength(100, MinimumLength = 2)] string Herramienta,
    [Required, StringLength(8000, MinimumLength = 3)] string Prompt,
    [Required, StringLength(300, MinimumLength = 3)] string Proposito,
    [StringLength(2000)] string? Resultado,
    TipoContenido? Tipo,
    int? ContenidoId,
    bool RevisadoPorHumano);

public record BitacoraDto(
    int Id, string UsuarioId, string Usuario, string Herramienta, string Prompt, string Proposito,
    string? Resultado, TipoContenido? Tipo, int? ContenidoId, bool RevisadoPorHumano, DateTime FechaUtc);

// ---------- Carga masiva ----------

public record ErrorCargaDto(int Fila, string[] Errores);

public record ResultadoCargaDto(int Recibidos, int Importados, IReadOnlyList<ErrorCargaDto> Errores);
