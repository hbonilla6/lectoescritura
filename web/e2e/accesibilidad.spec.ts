import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { cuentoAprobado, empezarJuego, entrar, nuevoEstudiante, unico } from './ayudas'

async function escanear(page: Page, nombre: string) {
  await page.waitForTimeout(450) // deja terminar las animaciones de aparición: a mitad del desvanecido el contraste se mide mal
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const resumen = r.violations.map(v => `${v.id} (${v.impact}): ${v.nodes.length} elemento(s) → ${v.nodes[0].html.slice(0, 140)}`)
  expect(resumen, `Problemas de accesibilidad en ${nombre}`).toEqual([])
}

for (const modo of ['light', 'dark'] as const) {
  test.describe(`modo ${modo}`, () => {
    test.use({ colorScheme: modo })

    test('estudiante: pantallas principales', async ({ page, request }) => {
      await page.goto('/login'); await escanear(page, 'login')
      await entrar(page, await nuevoEstudiante(request))
      await page.waitForLoadState('networkidle'); await escanear(page, 'inicio')
      for (const [ruta, nombre] of [['/cuentos', 'cuentos'], ['/poemas', 'poemas'], ['/refranes', 'refranes'], ['/juegos', 'juegos'], ['/progreso', 'progreso']]) {
        await page.goto(ruta); await page.waitForLoadState('networkidle'); await escanear(page, nombre)
      }
    })

    test('estudiante: cuento (leer, preguntas, resultado) y juegos', async ({ page, request }) => {
      const titulo = 'Accesible ' + unico()
      await cuentoAprobado(request, titulo)
      await entrar(page, await nuevoEstudiante(request))
      await page.goto('/cuentos'); await page.getByRole('link', { name: new RegExp(titulo) }).click()
      await expect(page.getByText('Página 1 de 2')).toBeVisible(); await escanear(page, 'cuento leyendo')
      await page.getByRole('button', { name: /Seguir/ }).click(); await page.getByRole('button', { name: /Terminé/ }).click()
      await expect(page.getByText('Pregunta 1 de 2')).toBeVisible(); await escanear(page, 'pregunta')
      await page.getByRole('button', { name: 'Un gato' }).click(); await escanear(page, 'pregunta respondida (mal)')
      await page.getByRole('button', { name: /Continuar/ }).click()
      await page.getByRole('button', { name: 'Feliz' }).click(); await escanear(page, 'pregunta respondida (bien)')
      await page.getByRole('button', { name: /Ver mi resultado/ }).click()
      await expect(page.getByRole('heading', { name: /Terminaste/ })).toBeVisible(); await escanear(page, 'resultado del cuento')

      await page.goto('/poemas'); await page.getByRole('link', { name: /La luna/ }).click(); await escanear(page, 'poema')
      for (const j of ['silabas', 'memoria', 'sopa', 'refranes', 'escritura']) {
        await page.goto(`/juegos/${j}`); await escanear(page, `niveles de ${j}`)
        await empezarJuego(page, j); await page.waitForTimeout(500); await escanear(page, `juego ${j}`)
      }
    })

    test('docente: panel', async ({ page }) => {
      await entrar(page, 'docente1')
      for (const t of ['contenido', 'nuevo', 'carga', 'palabras', 'estudiantes', 'reporte', 'bitacora']) {
        await page.goto(`/docente/${t}`); await page.waitForLoadState('networkidle'); await escanear(page, `panel ${t}`)
      }
    })
  })
}

test('modo lectura mantiene el contraste', async ({ page, request }) => {
  await entrar(page, await nuevoEstudiante(request))
  await page.goto('/poemas'); await page.getByRole('link', { name: /La luna/ }).click()
  await page.getByRole('button', { name: /Modo lectura/ }).click()
  await escanear(page, 'poema en modo lectura')
  await page.goto('/'); await page.waitForLoadState('networkidle'); await escanear(page, 'inicio en modo lectura')
  await page.goto('/progreso'); await escanear(page, 'progreso en modo lectura')
})
