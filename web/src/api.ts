import type { LoginRespuesta } from './types'

const CLAVE = 'lecto.sesion'

// sessionStorage: en computadoras compartidas la sesión termina al cerrar la pestaña.
export function leerSesion(): LoginRespuesta | null {
  try {
    const raw = sessionStorage.getItem(CLAVE)
    if (!raw) return null
    const s = JSON.parse(raw) as LoginRespuesta
    return new Date(s.expiraUtc).getTime() > Date.now() ? s : null
  } catch {
    return null
  }
}
export function guardarSesion(s: LoginRespuesta | null) {
  try {
    if (s) sessionStorage.setItem(CLAVE, JSON.stringify(s))
    else sessionStorage.removeItem(CLAVE)
  } catch {
    /* sin almacenamiento disponible: la sesión vive solo en memoria */
  }
}

export class ApiError extends Error {
  status: number
  detalles: string[]
  constructor(status: number, mensaje: string, detalles: string[] = []) {
    super(mensaje)
    this.status = status
    this.detalles = detalles
  }
}

let alExpirar: (() => void) | null = null
export function alSesionExpirada(fn: () => void) { alExpirar = fn }

/** Convierte la respuesta de error del servidor (ProblemDetails) en un mensaje legible. */
export async function mensajeDeError(r: Response): Promise<ApiError> {
  let titulo = ''
  const detalles: string[] = []
  try {
    const j = await r.json()
    titulo = j.title ?? ''
    if (j.errors) for (const v of Object.values(j.errors)) detalles.push(...(v as string[]))
  } catch {
    /* sin cuerpo JSON */
  }
  const porDefecto: Record<number, string> = {
    400: 'Revisa los datos e inténtalo de nuevo.',
    401: 'Tu sesión terminó. Entra de nuevo.',
    403: 'No tienes permiso para hacer esto.',
    404: 'No se encontró lo que buscas.',
    409: 'Esta acción no es posible en este momento.',
    423: 'Cuenta bloqueada unos minutos por demasiados intentos.',
    429: 'Demasiados intentos. Espera un momento.',
  }
  // Un título específico del servidor (por ejemplo "Marca exactamente una opción como correcta")
  // se muestra tal cual. Los errores de validación de campos traen detalles y un título genérico.
  const mensajeServidor = !detalles.length && titulo ? titulo : ''
  const texto = detalles.length ? 'Revisa los datos.' : mensajeServidor || porDefecto[r.status] || 'Algo salió mal. Intenta de nuevo.'
  return new ApiError(r.status, texto, detalles)
}

async function pedir<T>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  const sesion = leerSesion()
  const headers: Record<string, string> = {}
  if (cuerpo !== undefined) headers['Content-Type'] = 'application/json'
  if (sesion) headers.Authorization = `Bearer ${sesion.token}`

  let r: Response
  try {
    r = await fetch(ruta, { method: metodo, headers, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) })
  } catch {
    throw new ApiError(0, 'No hay conexión con el servidor. Revisa tu internet.')
  }
  if (r.status === 401 && sesion) {
    guardarSesion(null)
    alExpirar?.()
  }
  if (!r.ok) throw await mensajeDeError(r)
  if (r.status === 204) return undefined as T
  return (await r.json()) as T
}

export const api = {
  get: <T>(ruta: string) => pedir<T>('GET', ruta),
  post: <T = void>(ruta: string, cuerpo?: unknown) => pedir<T>('POST', ruta, cuerpo ?? {}),
  put: <T = void>(ruta: string, cuerpo: unknown) => pedir<T>('PUT', ruta, cuerpo),
  del: (ruta: string) => pedir<void>('DELETE', ruta),
}

/** Arma una query ignorando valores vacíos. */
export function query(p: Record<string, string | number | undefined | null>): string {
  const u = new URLSearchParams()
  for (const [k, v] of Object.entries(p)) if (v !== undefined && v !== null && v !== '') u.set(k, String(v))
  const s = u.toString()
  return s ? `?${s}` : ''
}
