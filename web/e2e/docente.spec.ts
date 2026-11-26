import { expect, test, type Page } from '@playwright/test'
import { CLAVE, cuentoAprobado, entrar, nuevoEstudiante, sinDesborde, unico } from './ayudas'


async function pestana(page: Page, nombre: string | RegExp) {
  await page.getByRole('navigation', { name: 'Secciones del panel' }).getByRole('link', { name: nombre }).click()
}

test('las pestañas del panel funcionan con clics y resaltan la sección actual', async ({ page }) => {
  await entrar(page, 'docente1')
  await expect(page).toHaveURL(/\/docente\/contenido$/)
  const secciones: [string, RegExp][] = [
    ['Agregar contenido', /\/docente\/nuevo$/], ['Carga masiva', /\/docente\/carga$/], ['Palabras de juegos', /\/docente\/palabras$/],
    ['Usuarios', /\/docente\/estudiantes$/], ['Progreso', /\/docente\/reporte$/], ['Bitácora de IA', /\/docente\/bitacora$/],
    ['Contenido y revisión', /\/docente\/contenido$/],
  ]
  for (const [nombre, url] of secciones) {
    await pestana(page, nombre)
    await expect(page).toHaveURL(url)
    await expect(page.getByRole('link', { name: nombre, exact: true })).toHaveAttribute('aria-current', 'page')
    await sinDesborde(page)
  }
})

test('flujo de revisión: crea un docente, otro aprueba y el estudiante lo ve', async ({ page, browser }) => {
  const titulo = 'Poema ' + unico()
  await entrar(page, 'docente1')
  await pestana(page, 'Agregar contenido')
  await page.getByLabel('¿Qué vas a agregar?').selectOption('Poema')
  await page.getByLabel('Título').fill(titulo)
  await page.getByLabel('Autor').fill('Docente Uno')
  await page.getByLabel('Versos').fill('Verso uno\nVerso dos')
  await page.getByLabel('Tema').fill('Prueba')
  await page.getByLabel('Valor').fill('Respeto')
  await page.getByRole('button', { name: 'Guardar borrador' }).click()
  // Al guardar, el docente ve qué sigue (no queda en un formulario vacío sin saber qué pasó).
  await expect(page.getByText(/Poema guardado/)).toBeVisible()
  await expect(page.getByText(/Quedó como borrador/)).toBeVisible()
  await sinDesborde(page)

  // Pregunta de comprensión con clave, sin salir de esta pantalla.
  await page.getByRole('button', { name: /Agregar preguntas de comprensión/ }).click()
  await page.getByLabel('Nueva pregunta').fill('¿Cuántos versos tiene?')
  await page.getByLabel('Opción 1', { exact: true }).fill('Dos')
  await page.getByLabel('Opción 2', { exact: true }).fill('Tres')
  await page.getByRole('button', { name: 'Agregar pregunta' }).click()
  await expect(page.getByText('✅ Dos')).toBeVisible()

  // Enviar a revisión desde ahí mismo.
  await page.getByRole('button', { name: /Enviar a revisión ahora/ }).click()
  await expect(page.getByText(/Ya está en revisión/)).toBeVisible()

  // Quien lo creó no puede aprobarlo.
  await page.getByRole('link', { name: 'Ir a la lista' }).click()
  await page.getByLabel('Tipo').selectOption('Poema')
  await page.getByLabel('Buscar').fill(titulo)
  const fila = page.getByRole('row', { name: new RegExp(titulo) })
  await expect(fila.getByText('En revisión')).toBeVisible()
  await fila.getByRole('button', { name: 'Aprobar' }).click()
  await expect(page.getByRole('alert')).toContainText(/Otro docente/)

  // El otro docente lo aprueba.
  const ctx2 = await browser.newContext(page.context()['_options'])
  const p2 = await ctx2.newPage()
  await entrar(p2, 'docente2')
  await expect(p2.getByRole('navigation', { name: 'Secciones del panel' }).getByText(/por revisar/)).toBeVisible()
  await p2.getByLabel('Tipo').selectOption('Poema')
  await p2.getByLabel('Estado').selectOption('EnRevision')
  await p2.getByLabel('Buscar').fill(titulo)
  const fila2 = p2.getByRole('row', { name: new RegExp(titulo) })
  await fila2.getByRole('button', { name: 'Aprobar' }).click()
  await expect(fila2).toHaveCount(0) // ya no aparece en "En revisión"
  await ctx2.close()

  // La estudiante ya puede leerlo.
  const ctx3 = await browser.newContext(page.context()['_options'])
  const p3 = await ctx3.newPage()
  await entrar(p3, 'ana')
  await p3.goto('/poemas')
  await p3.getByRole('button', { name: 'Todos' }).click()
  await p3.getByLabel('Buscar').fill(titulo)
  await p3.getByRole('link', { name: new RegExp(titulo) }).click()
  await expect(p3.getByText('Verso uno')).toBeVisible()
  await p3.getByRole('button', { name: /Terminé/ }).click()
  await expect(p3.getByText('¿Cuántos versos tiene?')).toBeVisible()
  await ctx3.close()
})

test('carga masiva: importa lo válido y muestra el error por fila', async ({ page }) => {
  await entrar(page, 'docente1')
  await pestana(page, 'Carga masiva')
  const nombre = unico()
  const archivo = [
    { texto: `Refrán válido ${nombre} para niños`, significado: 'Un significado claro.', ejemplo: 'Un ejemplo claro.', ciclo: 'Segundo', tema: 'Prueba', valor: 'Respeto', generadoConIA: false },
    { texto: '', significado: 'x', ejemplo: 'y', ciclo: 'Primero', tema: 'Prueba', valor: 'Respeto', generadoConIA: false },
  ]
  await page.getByLabel(/Archivo/).setInputFiles({ name: 'refranes.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(archivo)) })
  await expect(page.getByText(/1.* de 2 importados/)).toBeVisible()
  await expect(page.getByText(/Fila 2/)).toBeVisible()

  await page.getByLabel(/Archivo/).setInputFiles({ name: 'mal.json', mimeType: 'application/json', buffer: Buffer.from('{no es json') })
  await expect(page.getByRole('alert')).toContainText(/no es un JSON válido/)
  await sinDesborde(page)
})

test('palabras: valida las sílabas y agrega una palabra', async ({ page }) => {
  await entrar(page, 'docente1')
  await pestana(page, 'Palabras de juegos')
  await page.getByLabel('Palabra', { exact: true }).fill('casa')
  await page.getByLabel('Sílabas').fill('ca-so')
  await page.getByRole('button', { name: 'Agregar palabra' }).click()
  await expect(page.getByRole('alert')).toContainText(/formar la palabra/)

  const w = unico()
  await page.getByLabel('Palabra', { exact: true }).fill(w)
  await page.getByLabel('Sílabas').fill(w.slice(0, 3) + '-' + w.slice(3))
  await page.getByRole('button', { name: 'Agregar palabra' }).click()
  await expect(page.getByRole('cell', { name: new RegExp(`\\b${w}$`) }).first()).toBeVisible()
  await sinDesborde(page)
})

test('usuarios: crea un estudiante que puede entrar y luego se desactiva', async ({ page, browser }) => {
  const u = 'est' + unico()
  await entrar(page, 'docente1')
  await pestana(page, 'Usuarios')
  await page.getByLabel('Nombre completo').fill('Niño de Prueba')
  await page.getByLabel(/^Usuario/).fill(u)
  await page.getByLabel('Contraseña inicial').fill(CLAVE)
  await page.getByLabel('Grado').fill('4°')
  await page.getByRole('button', { name: 'Crear usuario' }).click()
  await expect(page.getByText(`Usuario “${u}” creado.`)).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Rol' })).toHaveCount(0) // el docente no elige rol: solo estudiantes

  const ctx = await browser.newContext(page.context()['_options'])
  const p2 = await ctx.newPage()
  await entrar(p2, u)
  await expect(p2.getByRole('heading', { name: /Hola, Niño/ })).toBeVisible()

  await page.getByLabel('Buscar').fill(u)
  const fila = page.getByRole('row', { name: new RegExp(u) })
  await fila.getByRole('button', { name: 'Desactivar' }).click()
  await expect(fila.getByText('Inactivo')).toBeVisible()
  await p2.goto('/cuentos')
  await expect(p2).toHaveURL(/login/) // la sesión de una cuenta desactivada deja de servir
  await ctx.close()
})

test('reporte de progreso y bitácora de IA', async ({ page }) => {
  await entrar(page, 'docente1')
  await pestana(page, 'Progreso')
  await expect(page.getByRole('cell', { name: 'Ana López' })).toBeVisible()
  await page.getByLabel('Grado').fill('9°')
  await expect(page.getByText('No hay estudiantes con ese filtro.')).toBeVisible()

  await pestana(page, 'Bitácora de IA')
  const nota = 'Propósito ' + unico()
  await page.getByLabel('Herramienta').fill('Asistente de IA')
  await page.getByLabel('Propósito').fill(nota)
  await page.getByLabel('Prompt usado').fill('Escribe un cuento corto para primer ciclo')
  await page.getByRole('button', { name: 'Registrar' }).click()
  await expect(page.getByText('Registrado en la bitácora.')).toBeVisible()
  await expect(page.getByRole('cell', { name: nota })).toBeVisible()
  await sinDesborde(page)
})

test('errores de entrada: contraseña incorrecta muestra un mensaje claro', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Usuario').fill('docente1')
  await page.getByLabel('Contraseña', { exact: true }).fill('incorrecta1')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('alert')).toHaveText(/Usuario o contraseña incorrectos/)
  await sinDesborde(page)
})

test('editar: se corrige un refrán sin borrarlo', async ({ page, request }) => {
  await entrar(page, 'docente1')
  const t = 'Refrán ' + unico()
  await pestana(page, 'Agregar contenido')
  await page.getByLabel('¿Qué vas a agregar?').selectOption('Refran')
  await page.getByLabel('Refrán', { exact: true }).fill(t)
  await page.getByLabel('Significado explicado para niños').fill('Un significado.')
  await page.getByLabel('Ejemplo de uso').fill('Un ejemplo.')
  await page.getByLabel('Tema').fill('Prueba'); await page.getByLabel('Valor').fill('Respeto')
  await page.getByRole('button', { name: 'Guardar borrador' }).click()
  await expect(page.getByText(/Refrán guardado/)).toBeVisible()
  await page.getByRole('button', { name: /Crear otro refrán/ }).click()
  await expect(page.getByLabel('Refrán', { exact: true })).toHaveValue('') // formulario limpio para seguir

  await page.goto('/docente/contenido')
  await page.getByLabel('Tipo').selectOption('Refran')
  await page.getByLabel('Buscar').fill(t)
  const fila = page.getByRole('row', { name: new RegExp(t) })
  await fila.getByRole('button', { name: 'Editar' }).click()
  await expect(page.getByLabel('Refrán', { exact: true })).toHaveValue(t) // viene cargado
  await page.getByLabel('Significado explicado para niños').fill('Un significado corregido.')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByText('Cambios guardados')).toBeVisible()
  await sinDesborde(page)
})

test('contraseña olvidada: el docente asigna una nueva y el niño puede volver a entrar', async ({ page, request, browser }) => {
  const u = await nuevoEstudiante(request)
  await entrar(page, 'docente1')
  await pestana(page, 'Usuarios')
  await page.getByLabel('Buscar').fill(u)
  page.once('dialog', d => d.accept('Nueva-Clave-77'))
  await page.getByRole('row', { name: new RegExp(u) }).getByRole('button', { name: /Nueva contraseña/ }).click()
  await expect(page.getByText(/Nueva contraseña de Niña Prueba: Nueva-Clave-77/)).toBeVisible()

  const ctx = await browser.newContext(page.context()['_options'])
  const p2 = await ctx.newPage()
  await entrar(p2, u, 'Nueva-Clave-77')
  await expect(p2.getByRole('heading', { name: /Hola, Niña/ })).toBeVisible()
  await ctx.close()
})

test('carga masiva desde Excel: CSV con ";" y tildes en Windows-1252', async ({ page }) => {
  await entrar(page, 'docente1')
  await pestana(page, 'Carga masiva')
  const n = unico()
  const csv = `texto;significado;ejemplo;ciclo;tema;valor\r\nNo dejes para mañana ${n};Haz hoy lo que puedes hacer hoy;Hice la tarea hoy;Primer ciclo;Responsabilidad;Perseverancia\r\n;sin texto;x;1;T;V\r\n`
  await page.getByLabel(/Archivo/).setInputFiles({ name: 'refranes.csv', mimeType: 'text/csv', buffer: Buffer.from(csv, 'latin1') })
  await expect(page.getByText(/1.* de 2 importados como borrador/)).toBeVisible()
  await expect(page.getByText(/Fila 2/)).toBeVisible()

  // Las tildes llegaron bien aunque el archivo no era UTF-8.
  await pestana(page, 'Contenido y revisión')
  await page.getByLabel('Tipo').selectOption('Refran')
  await page.getByLabel('Buscar').fill(n)
  await expect(page.getByRole('row', { name: new RegExp(`mañana ${n}`) })).toBeVisible()

  await pestana(page, 'Carga masiva')
  await page.getByLabel(/Archivo/).setInputFiles({ name: 'incompleto.csv', mimeType: 'text/csv', buffer: Buffer.from('texto;ciclo\nA;1') })
  await expect(page.getByRole('alert')).toContainText(/faltan estas columnas/)
  await sinDesborde(page)
})

test('editar un cuento aprobado avisa y lo regresa a borrador', async ({ page, request }) => {
  const t = 'Aprobado ' + unico()
  const id = await cuentoAprobado(request, t)
  await entrar(page, 'docente1')
  await page.goto(`/docente/editar/Cuento/${id}`)
  await expect(page.getByText(/Este contenido está aprobado/)).toBeVisible()
  await expect(page.getByLabel('Título')).toHaveValue(t)
  await expect(page.getByLabel('Página 2')).toHaveValue('El perro corrió feliz.') // las páginas vienen cargadas
  await page.getByLabel('Página 2').fill('El perro corrió muy feliz.')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByText('Cambios guardados')).toBeVisible()
  await expect(page.getByText(/Quedó como borrador/)).toBeVisible()

  await page.getByRole('link', { name: 'Ir a la lista' }).click()
  await page.getByLabel('Buscar').fill(t)
  await expect(page.getByRole('row', { name: new RegExp(t) }).getByText('Borrador')).toBeVisible()
})
