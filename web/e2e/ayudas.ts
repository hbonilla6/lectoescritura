import { expect, type APIRequestContext, type Page } from '@playwright/test'

export const CLAVE = 'Demo-12345'

export const unico = () => Array.from({ length: 8 }, () => 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)]).join('')

export async function entrar(page: Page, usuario: string, clave = CLAVE) {
  await page.goto('/login')
  await page.getByLabel('Usuario').fill(usuario)
  await page.getByLabel('Contraseña', { exact: true }).fill(clave)
  await page.getByRole('button', { name: /Entrar/ }).click()
  await expect(page.getByRole('button', { name: 'Salir' })).toBeVisible()
}

/** Falla la prueba si la página se desborda horizontalmente (típico problema en celular). */
export async function sinDesborde(page: Page) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(extra, 'desborde horizontal en px').toBeLessThanOrEqual(1)
}

const NIVELES = { 1: /Fácil/, 2: /Medio/, 3: /Difícil/ } as const
export async function empezarJuego(page: Page, ruta: string, nivel: 1 | 2 | 3 = 1) {
  await page.goto(`/juegos/${ruta}`)
  await page.getByRole('button', { name: NIVELES[nivel] }).click()
}

async function token(request: APIRequestContext, usuario: string) {
  const r = await request.post('/api/auth/login', { data: { usuario, password: CLAVE } })
  expect(r.ok(), `login de ${usuario}`).toBeTruthy()
  return { Authorization: `Bearer ${(await r.json()).token}` }
}

export async function cabecera(page: Page) {
  const t = await page.evaluate(() => JSON.parse(sessionStorage.getItem('lecto.sesion') ?? '{}').token)
  return { Authorization: `Bearer ${t}` }
}

/** Crea un estudiante nuevo (sin ningún progreso) de 2.º grado y devuelve su usuario. */
export async function nuevoEstudiante(request: APIRequestContext, grado = '2°') {
  const h = await token(request, 'docente1')
  const usuario = 'ni' + unico()
  const r = await request.post('/api/usuarios', { headers: h, data: { usuario, password: CLAVE, nombreCompleto: 'Niña Prueba', rol: 'Estudiante', grado, seccion: 'A' } })
  expect(r.status()).toBe(201)
  return usuario
}

/** Crea un cuento de primer ciclo, lo revisa un segundo docente y lo deja aprobado, con 2 preguntas. */
export async function cuentoAprobado(request: APIRequestContext, titulo: string) {
  const d1 = await token(request, 'docente1'), d2 = await token(request, 'docente2')
  const c = await request.post('/api/cuentos', { headers: d1, data: {
    titulo, ciclo: 'Primero', tema: 'Prueba', valor: 'Respeto', generadoConIA: false, portadaUrl: null,
    paginas: [{ orden: 1, texto: 'Había una vez un perro.', ilustracionUrl: null }, { orden: 2, texto: 'El perro corrió feliz.', ilustracionUrl: null }] } })
  const { id } = await c.json()
  await request.put(`/api/cuentos/${id}/estado`, { headers: d1, data: { estado: 'EnRevision' } })
  await request.put(`/api/cuentos/${id}/estado`, { headers: d2, data: { estado: 'Aprobado' } })
  for (const [enunciado, ok, mal] of [['¿Quién es el protagonista?', 'Un perro', 'Un gato'], ['¿Cómo corrió el perro?', 'Feliz', 'Triste']])
    await request.post('/api/preguntas', { headers: d1, data: { tipo: 'Cuento', contenidoId: id, enunciado,
      opciones: [{ texto: ok, esCorrecta: true }, { texto: mal, esCorrecta: false }] } })
  return id as number
}

export async function palabrasApi(page: Page, ciclo: string) {
  const r = await page.request.get(`/api/palabras?ciclo=${ciclo}&cantidad=100`, { headers: await cabecera(page) })
  return (await r.json()) as { texto: string; silabas: string }[]
}
