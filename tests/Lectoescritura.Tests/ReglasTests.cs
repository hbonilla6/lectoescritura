using Lectoescritura.Api.Domain;
using Lectoescritura.Api.Services;

namespace Lectoescritura.Tests;

public class ReglasTests
{
    [Fact]
    public void Creador_no_puede_aprobar_su_contenido() =>
        Assert.NotNull(EstadoRevisionRules.Validar(EstadoRevision.EnRevision, EstadoRevision.Aprobado, null, false, true));

    [Fact]
    public void Otro_docente_puede_aprobar() =>
        Assert.Null(EstadoRevisionRules.Validar(EstadoRevision.EnRevision, EstadoRevision.Aprobado, null, false, false));

    [Fact]
    public void Admin_puede_aprobar_aunque_sea_creador() =>
        Assert.Null(EstadoRevisionRules.Validar(EstadoRevision.EnRevision, EstadoRevision.Aprobado, null, true, true));

    [Fact]
    public void No_se_aprueba_un_borrador_sin_pasar_por_revision() =>
        Assert.NotNull(EstadoRevisionRules.Validar(EstadoRevision.Borrador, EstadoRevision.Aprobado, null, true, false));

    [Fact]
    public void Rechazar_exige_motivo()
    {
        Assert.NotNull(EstadoRevisionRules.Validar(EstadoRevision.EnRevision, EstadoRevision.Rechazado, "  ", false, false));
        Assert.Null(EstadoRevisionRules.Validar(EstadoRevision.EnRevision, EstadoRevision.Rechazado, "Falta ortografía", false, false));
    }

    [Fact]
    public void Mismo_estado_se_rechaza() =>
        Assert.NotNull(EstadoRevisionRules.Validar(EstadoRevision.Borrador, EstadoRevision.Borrador, null, true, false));
}
