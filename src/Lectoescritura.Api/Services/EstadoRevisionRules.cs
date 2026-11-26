using Lectoescritura.Api.Domain;

namespace Lectoescritura.Api.Services;

/// <summary>
/// Reglas del flujo de revisión. Todo contenido nace en Borrador y solo se publica
/// (Aprobado) cuando lo revisa alguien distinto de quien lo creó, salvo el administrador.
/// </summary>
public static class EstadoRevisionRules
{
    public static string? Validar(
        EstadoRevision actual, EstadoRevision nuevo, string? observacion,
        bool esAdministrador, bool esCreador)
    {
        if (actual == nuevo)
            return $"El contenido ya está en estado {actual}.";

        var permitido = (actual, nuevo) switch
        {
            (EstadoRevision.Borrador, EstadoRevision.EnRevision) => true,
            (EstadoRevision.EnRevision, EstadoRevision.Aprobado) => true,
            (EstadoRevision.EnRevision, EstadoRevision.Rechazado) => true,
            (EstadoRevision.EnRevision, EstadoRevision.Borrador) => true,
            (EstadoRevision.Rechazado, EstadoRevision.Borrador) => true,
            (EstadoRevision.Rechazado, EstadoRevision.EnRevision) => true,
            (EstadoRevision.Aprobado, EstadoRevision.Borrador) => true,
            _ => false,
        };
        if (!permitido)
            return $"No se puede pasar de {actual} a {nuevo}.";

        if (nuevo is EstadoRevision.Aprobado or EstadoRevision.Rechazado)
        {
            if (esCreador && !esAdministrador)
                return "Otro docente debe revisar este contenido: quien lo creó no puede aprobarlo ni rechazarlo.";
            if (nuevo == EstadoRevision.Rechazado && string.IsNullOrWhiteSpace(observacion))
                return "Indica el motivo del rechazo en la observación.";
        }
        return null;
    }
}
