using System.Net;
using System.Net.Http.Json;
using Lectoescritura.Api.Domain;
using Lectoescritura.Api.Dtos;

namespace Lectoescritura.Tests;

public class ApiTests(ApiFactory f) : IClassFixture<ApiFactory>
{
    private static readonly System.Text.Json.JsonSerializerOptions J = ApiFactory.Json;

    private static CuentoCrearDto Cuento(string titulo = "El patito") => new(
        titulo, Ciclo.Primero, "Animales", "Respeto", null, true,
        [new CuentoPaginaDto(1, "Había una vez un patito.", null), new CuentoPaginaDto(2, "Fin.", null)]);

    private async Task<(HttpClient admin, HttpClient doc1, HttpClient doc2, HttpClient est)> Usuarios(string sufijo)
    {
        var admin = await f.Login("admin", ApiFactory.AdminPass);
        return (admin,
            await f.CrearYEntrar(admin, "doc1" + sufijo, Roles.Docente),
            await f.CrearYEntrar(admin, "doc2" + sufijo, Roles.Docente),
            await f.CrearYEntrar(admin, "est1" + sufijo, Roles.Estudiante, "2°"));
    }

    private static async Task<int> CrearCuentoAprobado(HttpClient creador, HttpClient revisor, string titulo)
    {
        var r = await creador.PostAsJsonAsync("/api/cuentos", Cuento(titulo), J);
        Assert.Equal(HttpStatusCode.Created, r.StatusCode);
        var id = (await r.Content.ReadFromJsonAsync<CuentoDetalleDto>(J))!.Id;
        Assert.Equal(HttpStatusCode.NoContent,
            (await creador.PutAsJsonAsync($"/api/cuentos/{id}/estado", new CambiarEstadoDto(EstadoRevision.EnRevision, null), J)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent,
            (await revisor.PutAsJsonAsync($"/api/cuentos/{id}/estado", new CambiarEstadoDto(EstadoRevision.Aprobado, null), J)).StatusCode);
        return id;
    }

    [Fact]
    public async Task Login_con_clave_incorrecta_da_401_y_sin_token_da_401()
    {
        var anon = f.ClienteAnonimo();
        var r = await anon.PostAsJsonAsync("/api/auth/login", new LoginDto("admin", "mala"), J);
        Assert.Equal(HttpStatusCode.Unauthorized, r.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await anon.GetAsync("/api/cuentos")).StatusCode);
    }

    [Fact]
    public async Task Estudiante_no_puede_crear_contenido()
    {
        var (_, _, _, est) = await Usuarios("a");
        Assert.Equal(HttpStatusCode.Forbidden, (await est.PostAsJsonAsync("/api/cuentos", Cuento(), J)).StatusCode);
    }

    [Fact]
    public async Task Flujo_de_revision_oculta_el_borrador_al_estudiante_y_exige_otro_revisor()
    {
        var (_, doc1, doc2, est) = await Usuarios("b");
        var r = await doc1.PostAsJsonAsync("/api/cuentos", Cuento("Borrador oculto"), J);
        var id = (await r.Content.ReadFromJsonAsync<CuentoDetalleDto>(J))!.Id;

        Assert.Equal(HttpStatusCode.NotFound, (await est.GetAsync($"/api/cuentos/{id}")).StatusCode);
        var lista = (await est.GetFromJsonAsync<Pagina<CuentoResumenDto>>("/api/cuentos?tamano=50", J))!;
        Assert.DoesNotContain(lista.Items, c => c.Id == id);

        await doc1.PutAsJsonAsync($"/api/cuentos/{id}/estado", new CambiarEstadoDto(EstadoRevision.EnRevision, null), J);
        var propio = await doc1.PutAsJsonAsync($"/api/cuentos/{id}/estado", new CambiarEstadoDto(EstadoRevision.Aprobado, null), J);
        Assert.Equal(HttpStatusCode.Conflict, propio.StatusCode);

        var ok = await doc2.PutAsJsonAsync($"/api/cuentos/{id}/estado", new CambiarEstadoDto(EstadoRevision.Aprobado, null), J);
        Assert.Equal(HttpStatusCode.NoContent, ok.StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await est.GetAsync($"/api/cuentos/{id}")).StatusCode);

        // Editar un cuento aprobado lo devuelve a Borrador y desaparece para el estudiante.
        await doc1.PutAsJsonAsync($"/api/cuentos/{id}", Cuento("Borrador oculto editado"), J);
        Assert.Equal(HttpStatusCode.NotFound, (await est.GetAsync($"/api/cuentos/{id}")).StatusCode);
    }

    [Fact]
    public async Task Filtros_por_ciclo_tema_y_busqueda()
    {
        var (_, doc1, doc2, est) = await Usuarios("c");
        var id = await CrearCuentoAprobado(doc1, doc2, "Zorro filtrable");
        var lista = (await est.GetFromJsonAsync<Pagina<CuentoResumenDto>>(
            "/api/cuentos?ciclo=Primero&tema=animales&q=zorro", J))!;
        Assert.Contains(lista.Items, c => c.Id == id);
        var otro = (await est.GetFromJsonAsync<Pagina<CuentoResumenDto>>("/api/cuentos?ciclo=Segundo&q=zorro", J))!;
        Assert.DoesNotContain(otro.Items, c => c.Id == id);
    }

    [Fact]
    public async Task Preguntas_ocultan_la_clave_al_estudiante_y_validan_respuesta()
    {
        var (_, doc1, doc2, est) = await Usuarios("d");
        var id = await CrearCuentoAprobado(doc1, doc2, "Con preguntas");
        var dto = new PreguntaCrearDto(TipoContenido.Cuento, id, "¿Quién es el protagonista?",
            [new OpcionCrearDto("Un patito", true), new OpcionCrearDto("Un gato", false)]);
        var creada = await doc1.PostAsJsonAsync("/api/preguntas", dto, J);
        Assert.Equal(HttpStatusCode.Created, creada.StatusCode);

        var sinClave = (await est.GetFromJsonAsync<List<PreguntaDto>>($"/api/preguntas?tipo=Cuento&contenidoId={id}", J))!;
        Assert.All(sinClave[0].Opciones, o => Assert.Null(o.EsCorrecta));
        var conClave = (await doc1.GetFromJsonAsync<List<PreguntaDto>>($"/api/preguntas?tipo=Cuento&contenidoId={id}", J))!;
        Assert.Single(conClave[0].Opciones, o => o.EsCorrecta == true);

        var buena = sinClave[0].Opciones.First(o => o.Texto == "Un patito");
        var mala = sinClave[0].Opciones.First(o => o.Texto == "Un gato");
        var r1 = (await (await est.PostAsJsonAsync($"/api/preguntas/{sinClave[0].Id}/responder", new ResponderDto(buena.Id), J))
            .Content.ReadFromJsonAsync<RespuestaResultadoDto>(J))!;
        var r2 = (await (await est.PostAsJsonAsync($"/api/preguntas/{sinClave[0].Id}/responder", new ResponderDto(mala.Id), J))
            .Content.ReadFromJsonAsync<RespuestaResultadoDto>(J))!;
        Assert.True(r1.Correcta);
        Assert.False(r2.Correcta);
        Assert.Equal(buena.Id, r2.OpcionCorrectaId);

        var dosCorrectas = dto with { Opciones = [new OpcionCrearDto("a", true), new OpcionCrearDto("b", true)] };
        Assert.Equal(HttpStatusCode.BadRequest, (await doc1.PostAsJsonAsync("/api/preguntas", dosCorrectas, J)).StatusCode);
    }

    [Fact]
    public async Task Progreso_es_idempotente_y_el_docente_lo_ve_en_el_reporte()
    {
        var (_, doc1, doc2, est) = await Usuarios("e");
        var id = await CrearCuentoAprobado(doc1, doc2, "Para leer");

        for (var i = 0; i < 2; i++)
            Assert.Equal(HttpStatusCode.NoContent,
                (await est.PostAsJsonAsync("/api/progreso/lecturas", new LecturaCompletadaDto(TipoContenido.Cuento, id), J)).StatusCode);
        await est.PostAsJsonAsync("/api/progreso/puntajes", new PuntajeCrearDto(TipoJuego.Silabas, 1, 80), J);
        await est.PostAsJsonAsync("/api/progreso/puntajes", new PuntajeCrearDto(TipoJuego.Silabas, 1, 100), J);

        var mio = (await est.GetFromJsonAsync<ResumenProgresoDto>("/api/progreso/mio", J))!;
        Assert.Equal(1, mio.LecturasCompletadas);
        Assert.Equal(100, mio.Juegos.Single().MejorPuntaje);
        Assert.Equal(90, mio.Juegos.Single().Promedio);

        var reporte = (await doc1.GetFromJsonAsync<List<ReporteEstudianteDto>>("/api/progreso/reporte?grado=2°", J))!;
        var fila = reporte.Single(x => x.Usuario == "est1e");
        Assert.Equal(1, fila.LecturasCompletadas);
        Assert.Equal(180, fila.PuntajeTotal);

        // Un estudiante no puede ver el reporte del grupo.
        Assert.Equal(HttpStatusCode.Forbidden, (await est.GetAsync("/api/progreso/reporte")).StatusCode);
    }

    [Fact]
    public async Task No_se_marca_lectura_de_contenido_no_aprobado()
    {
        var (_, doc1, _, est) = await Usuarios("f");
        var r = await doc1.PostAsJsonAsync("/api/cuentos", Cuento("Sin aprobar"), J);
        var id = (await r.Content.ReadFromJsonAsync<CuentoDetalleDto>(J))!.Id;
        Assert.Equal(HttpStatusCode.NotFound,
            (await est.PostAsJsonAsync("/api/progreso/lecturas", new LecturaCompletadaDto(TipoContenido.Cuento, id), J)).StatusCode);
    }

    [Fact]
    public async Task Carga_masiva_importa_validos_como_borrador_y_reporta_errores_por_fila()
    {
        var (_, doc1, _, est) = await Usuarios("g");
        var items = new[]
        {
            new RefranCrearDto("A buen entendedor, pocas palabras bastan", "Quien entiende rápido no necesita explicaciones largas.",
                "No repetí la regla porque a buen entendedor, pocas palabras bastan.", Ciclo.Segundo, "Comunicación", "Respeto", false),
            new RefranCrearDto("", "x", "y", Ciclo.Primero, "Tema", "Valor", false),
        };
        var r = await doc1.PostAsJsonAsync("/api/carga-masiva/refranes", items, J);
        var res = (await r.Content.ReadFromJsonAsync<ResultadoCargaDto>(J))!;
        Assert.Equal(2, res.Recibidos);
        Assert.Equal(1, res.Importados);
        Assert.Equal(2, res.Errores.Single().Fila);

        // Quedó como borrador: el estudiante no lo ve.
        var vistos = (await est.GetFromJsonAsync<Pagina<RefranDto>>("/api/refranes?q=entendedor", J))!;
        Assert.Empty(vistos.Items);
        var delDocente = (await doc1.GetFromJsonAsync<Pagina<RefranDto>>("/api/refranes?q=entendedor", J))!;
        Assert.Equal(EstadoRevision.Borrador, delDocente.Items.Single().Estado);
    }

    [Fact]
    public async Task Docente_no_puede_crear_otro_docente_y_cuenta_desactivada_pierde_acceso()
    {
        var (admin, doc1, _, _) = await Usuarios("h");
        var r = await doc1.PostAsJsonAsync("/api/usuarios",
            new CrearUsuarioDto("docintruso", "Clave-12345", "X Y", Roles.Docente, null, null), J);
        Assert.Equal(HttpStatusCode.Forbidden, r.StatusCode);

        var lista = (await admin.GetFromJsonAsync<Pagina<UsuarioListaDto>>("/api/usuarios?q=est1h", J))!;
        var estId = lista.Items.Single().Id;
        var est = await f.Login("est1h", "Clave-12345");
        Assert.Equal(HttpStatusCode.OK, (await est.GetAsync("/api/auth/yo")).StatusCode);
        await doc1.PostAsync($"/api/usuarios/{estId}/desactivar", null);
        Assert.Equal(HttpStatusCode.Unauthorized, (await est.GetAsync("/api/auth/yo")).StatusCode);
    }

    [Fact]
    public async Task Registro_publico_crea_solo_estudiantes_y_valida_clave()
    {
        var anon = f.ClienteAnonimo();
        var corta = await anon.PostAsJsonAsync("/api/auth/registro", new RegistroEstudianteDto("nino1", "123", "Niño Uno", "1°", null), J);
        Assert.Equal(HttpStatusCode.BadRequest, corta.StatusCode);
        var ok = await anon.PostAsJsonAsync("/api/auth/registro", new RegistroEstudianteDto("nino1", "Clave-12345", "Niño Uno", "1°", null), J);
        Assert.Equal(HttpStatusCode.Created, ok.StatusCode);
        var info = (await ok.Content.ReadFromJsonAsync<UsuarioInfoDto>(J))!;
        Assert.Equal([Roles.Estudiante], info.Roles);
    }

    [Fact]
    public async Task Bitacora_solo_para_personal_y_palabras_validan_silabas()
    {
        var (_, doc1, _, est) = await Usuarios("i");
        var b = new BitacoraCrearDto("ChatGPT", "Escribe un cuento corto sobre un patito", "Borrador de cuento", null, null, null, false);
        Assert.Equal(HttpStatusCode.Created, (await doc1.PostAsJsonAsync("/api/bitacora-ia", b, J)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await est.PostAsJsonAsync("/api/bitacora-ia", b, J)).StatusCode);

        var mala = new PalabraCrearDto("casa", "ca-so", Ciclo.Primero, 1, null);
        Assert.Equal(HttpStatusCode.BadRequest, (await doc1.PostAsJsonAsync("/api/palabras", mala, J)).StatusCode);
        var buena = new PalabraCrearDto("patito", "pa-ti-to", Ciclo.Primero, 1, null);
        Assert.Equal(HttpStatusCode.Created, (await doc1.PostAsJsonAsync("/api/palabras", buena, J)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await doc1.PostAsJsonAsync("/api/palabras", buena, J)).StatusCode);

        var lista = (await est.GetFromJsonAsync<List<PalabraDto>>("/api/palabras?ciclo=Primero&cantidad=1", J))!;
        Assert.Single(lista);
        Assert.Equal(Ciclo.Primero, lista[0].Ciclo);
    }

    [Fact]
    public async Task Lecturas_del_estudiante_se_listan_para_marcar_lo_leido()
    {
        var (_, doc1, doc2, est) = await Usuarios("j");
        var id = await CrearCuentoAprobado(doc1, doc2, "Para listar");
        Assert.Empty((await est.GetFromJsonAsync<List<LecturaItemDto>>("/api/progreso/lecturas", J))!);
        await est.PostAsJsonAsync("/api/progreso/lecturas", new LecturaCompletadaDto(TipoContenido.Cuento, id), J);
        var lista = (await est.GetFromJsonAsync<List<LecturaItemDto>>("/api/progreso/lecturas", J))!;
        Assert.Equal(new LecturaItemDto(TipoContenido.Cuento, id), Assert.Single(lista));
        // El personal no tiene "mis lecturas".
        Assert.Equal(HttpStatusCode.Forbidden, (await doc1.GetAsync("/api/progreso/lecturas")).StatusCode);
    }

    [Fact]
    public async Task Docente_restablece_la_clave_de_un_estudiante_y_la_cuenta_se_desbloquea()
    {
        var (admin, doc1, _, _) = await Usuarios("k");
        var anon = f.ClienteAnonimo();
        // Se bloquea la cuenta con 5 intentos fallidos.
        for (var i = 0; i < 5; i++) await anon.PostAsJsonAsync("/api/auth/login", new LoginDto("est1k", "mala-clave"), J);
        Assert.Equal(HttpStatusCode.Locked, (await anon.PostAsJsonAsync("/api/auth/login", new LoginDto("est1k", "Clave-12345"), J)).StatusCode);

        var estId = (await doc1.GetFromJsonAsync<Pagina<UsuarioListaDto>>("/api/usuarios?q=est1k", J))!.Items.Single().Id;
        Assert.Equal(HttpStatusCode.BadRequest, (await doc1.PostAsJsonAsync($"/api/usuarios/{estId}/restablecer-password", new RestablecerPasswordDto("1234567"), J)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await doc1.PostAsJsonAsync($"/api/usuarios/{estId}/restablecer-password", new RestablecerPasswordDto("Nueva-Clave-9"), J)).StatusCode);

        Assert.Equal(HttpStatusCode.Unauthorized, (await anon.PostAsJsonAsync("/api/auth/login", new LoginDto("est1k", "Clave-12345"), J)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await anon.PostAsJsonAsync("/api/auth/login", new LoginDto("est1k", "Nueva-Clave-9"), J)).StatusCode);

        // Un docente no puede cambiar la clave de otro docente; el administrador sí.
        var doc2Id = (await admin.GetFromJsonAsync<Pagina<UsuarioListaDto>>("/api/usuarios?q=doc2k", J))!.Items.Single().Id;
        Assert.Equal(HttpStatusCode.Forbidden, (await doc1.PostAsJsonAsync($"/api/usuarios/{doc2Id}/restablecer-password", new RestablecerPasswordDto("Otra-Clave-9"), J)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await admin.PostAsJsonAsync($"/api/usuarios/{doc2Id}/restablecer-password", new RestablecerPasswordDto("Otra-Clave-9"), J)).StatusCode);
    }
}
