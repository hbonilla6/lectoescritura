export type Ciclo = 'Primero' | 'Segundo'
export type Estado = 'Borrador' | 'EnRevision' | 'Aprobado' | 'Rechazado'
export type TipoContenido = 'Cuento' | 'Poema' | 'Refran'
export type TipoJuego = 'Silabas' | 'Memoria' | 'SopaDeLetras' | 'CompletarRefranes' | 'EscrituraGuiada'
export type Rol = 'Administrador' | 'Docente' | 'Estudiante'

export interface UsuarioInfo { id: string; usuario: string; nombreCompleto: string; grado: string | null; seccion: string | null; roles: Rol[] }
export interface LoginRespuesta { token: string; expiraUtc: string; usuario: UsuarioInfo }
export interface Pagina<T> { items: T[]; total: number; paginaActual: number; tamano: number }

export interface CuentoResumen { id: number; titulo: string; ciclo: Ciclo; tema: string; valor: string; portadaUrl: string | null; estado: Estado; numeroPaginas: number }
export interface CuentoPagina { orden: number; texto: string; ilustracionUrl: string | null }
export interface CuentoDetalle extends Omit<CuentoResumen, 'numeroPaginas'> { observacionRevision: string | null; generadoConIA: boolean; paginas: CuentoPagina[] }
export interface Poema { id: number; titulo: string; autor: string; texto: string; ciclo: Ciclo; tema: string; valor: string; estado: Estado; observacionRevision: string | null; generadoConIA: boolean }
export interface Refran { id: number; texto: string; significado: string; ejemplo: string; ciclo: Ciclo; tema: string; valor: string; estado: Estado; observacionRevision: string | null; generadoConIA: boolean }

export interface Opcion { id: number; texto: string; esCorrecta: boolean | null }
export interface Pregunta { id: number; tipo: TipoContenido; contenidoId: number; enunciado: string; opciones: Opcion[] }
export interface RespuestaResultado { correcta: boolean; opcionCorrectaId: number | null }
export interface Palabra { id: number; texto: string; silabas: string; ciclo: Ciclo; dificultad: number; imagenUrl: string | null }

export interface ResumenJuego { juego: TipoJuego; partidas: number; mejorPuntaje: number; promedio: number }
export interface ResumenProgreso { lecturasCompletadas: number; cuentosLeidos: number; poemasLeidos: number; refranesLeidos: number; juegos: ResumenJuego[] }
export interface ReporteEstudiante { usuarioId: string; usuario: string; nombreCompleto: string; grado: string | null; seccion: string | null; lecturasCompletadas: number; partidasJugadas: number; puntajeTotal: number; ultimaActividadUtc: string | null }
export interface UsuarioLista { id: string; usuario: string; nombreCompleto: string; grado: string | null; seccion: string | null; activo: boolean; roles: Rol[] }
export interface Bitacora { id: number; usuario: string; herramienta: string; prompt: string; proposito: string; resultado: string | null; tipo: TipoContenido | null; contenidoId: number | null; revisadoPorHumano: boolean; fechaUtc: string }
export interface ResultadoCarga { recibidos: number; importados: number; errores: { fila: number; errores: string[] }[] }

export const NOMBRE_JUEGO: Record<TipoJuego, string> = {
  Silabas: 'Formar palabras',
  Memoria: 'Memoria',
  SopaDeLetras: 'Sopa de letras',
  CompletarRefranes: 'Completar refranes',
  EscrituraGuiada: 'Escribe la palabra',
}
export const NOMBRE_CICLO: Record<Ciclo, string> = { Primero: 'Primer ciclo (1° a 3°)', Segundo: 'Segundo ciclo (4° a 6°)' }
export const NOMBRE_ESTADO: Record<Estado, string> = { Borrador: 'Borrador', EnRevision: 'En revisión', Aprobado: 'Aprobado', Rechazado: 'Rechazado' }
