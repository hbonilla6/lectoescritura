import { expect, test } from '@playwright/test'
import { cabecera, cuentoAprobado, empezarJuego, entrar, nuevoEstudiante, palabrasApi, sinDesborde, unico } from './ayudas'

test.describe('lectura: nunca un callejón sin salida', () => {
  test('el inicio sugiere qué leer y muestra el avance', async ({ page, request }) => {
    await entrar(page, await nuevoEstudiante(request))
    await expect(page.getByRole('heading', { name: /Hola, Niña/ })).toBeVisible()
    await expect(page.getByText(/Lee tu primer cuento/)).toBeVisible()
    await expect(page.getByRole('link', { name: /Lee este cuento/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Cuentos.*0 de \d+ leídos/ })).toBeVisible()
    await expect(page.getByRole('link', { name: '0 estrellas ganadas' })).toBeVisible()
    await sinDesborde(page)
  })

  test('cuento completo: leer, responder, ver estrellas y decidir qué sigue', async ({ page, request }) => {
    const titulo = 'Cuento ' + unico()
    await cuentoAprobado(request, titulo)
    await entrar(page, await nuevoEstudiante(request))

    await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: /Cuentos/ }).click()
    await expect(page.getByRole('link', { name: new RegExp(titulo) })).toContainText('¡Nuevo!')
    await page.getByRole('link', { name: new RegExp(titulo) }).click()

    // Leer: avanza por las páginas y la última ofrece terminar.
    await expect(page.getByText('Página 1 de 2')).toBeVisible()
    await expect(page.getByRole('button', { name: /Terminé/ })).toHaveCount(0)
    await page.getByRole('button', { name: /Seguir/ }).click()
    await expect(page.getByText('El perro corrió feliz.')).toBeVisible()
    await sinDesborde(page)
    await page.getByRole('button', { name: /Terminé/ }).click()

    // Pregunta 1 (mal): se ve la correcta y hay cómo continuar.
    await expect(page.getByText('Pregunta 1 de 2')).toBeVisible()
    await page.getByRole('button', { name: 'Un gato' }).click()
    await expect(page.getByRole('button', { name: 'Un perro' })).toHaveClass(/correcta/)
    await expect(page.getByRole('button', { name: 'Un gato' })).toHaveClass(/incorrecta/)
    await sinDesborde(page)
    await page.getByRole('button', { name: /Continuar/ }).click()
    // Pregunta 2 (bien)
    await expect(page.getByText('Pregunta 2 de 2')).toBeVisible()
    await page.getByRole('button', { name: 'Feliz' }).click()
    await expect(page.getByText(/Muy bien|Correcto|Exacto|Eso es/)).toBeVisible()
    await page.getByRole('button', { name: /Ver mi resultado/ }).click()

    // Resultado: estrellas, qué entendió y al menos tres cosas para hacer a continuación.
    await expect(page.getByRole('heading', { name: new RegExp(`Terminaste «${titulo}»`) })).toBeVisible()
    await expect(page.getByText('Respondiste bien 1 de 2 preguntas.')).toBeVisible()
    await expect(page.getByRole('img', { name: '1 de 3 estrellas' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Leer el siguiente/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Jugar/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /Leer otra vez/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Ver todos los cuentos/ })).toBeVisible()
    await sinDesborde(page)

    // La estrella ganada se ve en la cabecera, y el cuento queda marcado como leído.
    await expect(page.getByRole('link', { name: '1 estrella ganada' })).toBeVisible()
    await page.getByRole('link', { name: /Ver todos los cuentos/ }).click()
    await expect(page.getByRole('link', { name: new RegExp(titulo) })).toContainText('✓ Leído')

    // "Leer el siguiente" lleva a otro cuento distinto.
    await page.getByRole('link', { name: new RegExp(titulo) }).click()
    await page.getByRole('button', { name: /Seguir/ }).click()
    await page.getByRole('button', { name: /Terminé/ }).click()
    await page.getByRole('button', { name: 'Un perro' }).click()
    await page.getByRole('button', { name: /Continuar/ }).click()
    await page.getByRole('button', { name: 'Feliz' }).click()
    await page.getByRole('button', { name: /Ver mi resultado/ }).click()
    await expect(page.getByRole('img', { name: '3 de 3 estrellas' })).toBeVisible()
    await page.getByRole('link', { name: /Leer el siguiente/ }).click()
    await expect(page).toHaveURL(/\/cuentos\/\d+$/)
    await expect(page.getByText('Página 1 de')).toBeVisible()
  })

  test('el botón "Leer otra vez" reinicia el cuento', async ({ page, request }) => {
    const titulo = 'Repetir ' + unico()
    await cuentoAprobado(request, titulo)
    await entrar(page, await nuevoEstudiante(request))
    await page.goto('/cuentos')
    await page.getByRole('link', { name: new RegExp(titulo) }).click()
    await page.getByRole('button', { name: /Seguir/ }).click()
    await page.getByRole('button', { name: /Terminé/ }).click()
    await page.getByRole('button', { name: 'Un perro' }).click(); await page.getByRole('button', { name: /Continuar/ }).click()
    await page.getByRole('button', { name: 'Feliz' }).click(); await page.getByRole('button', { name: /Ver mi resultado/ }).click()
    await page.getByRole('button', { name: /Leer otra vez/ }).click()
    await expect(page.getByText('Página 1 de 2')).toBeVisible()
    await expect(page.getByText('Había una vez un perro.')).toBeVisible()
  })

  test('poema: terminar lleva a las preguntas y al resultado', async ({ page, request }) => {
    await entrar(page, await nuevoEstudiante(request))
    await page.goto('/poemas')
    await page.getByRole('link', { name: /La luna/ }).click()
    await expect(page.getByRole('button', { name: /Terminé/ })).toBeVisible()
    await page.getByRole('button', { name: /Terminé/ }).click()
    await page.getByRole('button', { name: 'De noche' }).click()
    await page.getByRole('button', { name: /Ver mi resultado/ }).click()
    await expect(page.getByRole('heading', { name: /Terminaste «La luna»/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Jugar/ })).toBeVisible()
    await sinDesborde(page)
  })

  test('refranes en tarjetas: avanza, termina y propone jugar', async ({ page, request }) => {
    await entrar(page, await nuevoEstudiante(request))
    await page.goto('/refranes')
    const total = Number((await page.getByRole('progressbar', { name: /Refrán 1 de \d+/ }).getAttribute('aria-label'))!.match(/de (\d+)/)![1])
    expect(total).toBeGreaterThanOrEqual(3)
    for (let i = 1; i <= total; i++) {
      await expect(page.getByRole('progressbar', { name: `Refrán ${i} de ${total}` })).toBeVisible()
      await expect(page.getByText('Significa:')).toBeVisible()
      await page.getByRole('button', { name: /Lo entendí/ }).click()
    }
    await expect(page.getByRole('heading', { name: /Repasaste todos los refranes/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Jugar a completar refranes/ })).toBeVisible()
    await sinDesborde(page)
    // Ya entendidos: al volver, se marcan.
    await page.getByRole('button', { name: /Verlos otra vez/ }).click()
    await expect(page.getByText('✓ Ya lo entendiste')).toBeVisible()
  })

  test('progreso: las insignias y las estrellas reflejan lo hecho', async ({ page, request }) => {
    await entrar(page, await nuevoEstudiante(request))
    await page.goto('/progreso')
    await expect(page.getByText('Mis insignias (0 de 8)')).toBeVisible()
    await page.goto('/poemas'); await page.getByRole('link', { name: /La luna/ }).click()
    await page.getByRole('button', { name: /Terminé/ }).click()
    await page.getByRole('button', { name: 'De noche' }).click(); await page.getByRole('button', { name: /Ver mi resultado/ }).click()
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: /Progreso/ }).click()
    await expect(page.getByText('Mis insignias (1 de 8)')).toBeVisible()
    await expect(page.getByText('Primer paso')).toBeVisible()
    await expect(page.getByText('¡Lograda!')).toBeVisible()
    await sinDesborde(page)
  })

  test('el estudiante no ve el panel docente ni contenido sin aprobar', async ({ page, request }) => {
    await entrar(page, await nuevoEstudiante(request))
    await page.goto('/docente')
    await expect(page).not.toHaveURL(/docente/)
    const r = await page.request.get('/api/cuentos?estado=Borrador', { headers: await cabecera(page) })
    expect((await r.json()).items.every((c: { estado: string }) => c.estado === 'Aprobado')).toBe(true)
  })

  test('el inicio de sesión permite mostrar la contraseña', async ({ page }) => {
    await page.goto('/login')
    const campo = page.getByLabel('Contraseña', { exact: true })
    await expect(campo).toHaveAttribute('type', 'password')
    await page.getByLabel('Mostrar mi contraseña').check()
    await expect(campo).toHaveAttribute('type', 'text')
  })
})

test.describe('juegos', () => {
  test('sílabas: un toque elige el nivel, se resuelve con clics y se celebra con estrellas y récord', async ({ page, request }) => {
    await entrar(page, await nuevoEstudiante(request))
    const palabras = await palabrasApi(page, 'Primero')
    await page.goto('/juegos/silabas')
    await expect(page.getByRole('button', { name: /Fácil/ })).toBeVisible()
    await page.getByRole('button', { name: /Fácil/ }).click()
    for (let ronda = 0; ronda < 5; ronda++) {
      await expect(page.getByText(`Palabra ${ronda + 1} de 5`)).toBeVisible()
      const mostradas = (await page.locator('.silabas button.ficha').allTextContents()).sort()
      const w = palabras.find(p => JSON.stringify(p.silabas.split('-').sort()) === JSON.stringify(mostradas))!
      expect(w, `palabra para ${mostradas}`).toBeTruthy()
      for (const s of w.silabas.split('-')) await page.locator('.silabas button.ficha:not([disabled])', { hasText: new RegExp(`^${s}$`) }).first().click()
    }
    await expect(page.getByRole('heading', { name: '¡Increíble!' })).toBeVisible()
    await expect(page.getByRole('img', { name: '3 de 3 estrellas' })).toBeVisible()
    await expect(page.getByText('50 puntos')).toBeVisible()
    await expect(page.getByText('¡Nuevo récord!')).toBeVisible()
    // Qué sigue: subir de nivel, probar otro juego, inicio. Nunca un callejón sin salida.
    await expect(page.getByRole('button', { name: /Sube al nivel 2/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Probar:/ })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Ir al inicio' })).toBeVisible()
    await sinDesborde(page)
    await expect(page.getByRole('link', { name: '1 estrella ganada' })).toBeVisible()

    await page.getByRole('button', { name: /Sube al nivel 2/ }).click()
    await expect(page.getByText('Palabra 1 de 5')).toBeVisible()
  })

  test('sílabas: un orden incorrecto cuenta error y se puede reintentar', async ({ page, request }) => {
    await entrar(page, await nuevoEstudiante(request))
    const palabras = await palabrasApi(page, 'Primero')
    await empezarJuego(page, 'silabas')
    await expect(page.getByText('Palabra 1 de 5')).toBeVisible()
    const mostradas = await page.locator('.silabas button.ficha').allTextContents()
    const w = palabras.find(p => JSON.stringify(p.silabas.split('-').sort()) === JSON.stringify([...mostradas].sort()))!
    const correcta = w.silabas.split('-'), mala = [...correcta].reverse()
    test.skip(mala.join('-') === correcta.join('-'), 'palabra simétrica')
    for (const s of mala) await page.locator('.silabas button.ficha:not([disabled])', { hasText: new RegExp(`^${s}$`) }).first().click()
    await expect(page.getByText(/Ese no es el orden/)).toBeVisible()
    await expect(page.locator('.silabas button.ficha:not([disabled])').first()).toBeVisible({ timeout: 3000 })
  })

  test('memoria: se completan todos los pares', async ({ page, request }) => {
    await entrar(page, await nuevoEstudiante(request))
    await empezarJuego(page, 'memoria')
    const cartas = page.locator('.carta')
    await expect(cartas.first()).toBeVisible()
    const total = await cartas.count()
    const norm = (t: string) => t.replace(/ · /g, '')
    const etiqueta = new Map<number, string>(), hechas = new Set<number>()
    async function abrir(i: number) {
      await cartas.nth(i).click()
      await expect(cartas.nth(i)).not.toHaveAttribute('aria-label', 'Carta boca abajo')
      etiqueta.set(i, norm((await cartas.nth(i).getAttribute('aria-label')) ?? ''))
    }
    while (hechas.size < total) {
      const a = [...Array(total).keys()].find(i => !hechas.has(i))!
      const conocida = [...etiqueta].find(([j, t]) => j !== a && !hechas.has(j) && t === etiqueta.get(a))
      if (etiqueta.has(a) && conocida) { await abrir(a); await abrir(conocida[0]); hechas.add(a); hechas.add(conocida[0]); continue }
      await abrir(a)
      const conocido = [...etiqueta].find(([j, t]) => j !== a && !hechas.has(j) && t === etiqueta.get(a))
      if (conocido) { await abrir(conocido[0]); hechas.add(a); hechas.add(conocido[0]); continue }
      const b = [...Array(total).keys()].find(i => i !== a && !hechas.has(i) && !etiqueta.has(i))!
      await abrir(b)
      if (etiqueta.get(a) === etiqueta.get(b)) { hechas.add(a); hechas.add(b) }
      else await expect(cartas.nth(b)).toHaveAttribute('aria-label', 'Carta boca abajo', { timeout: 3000 })
    }
    await expect(page.getByRole('heading', { name: /Increíble|Muy bien|Buen intento/ })).toBeVisible({ timeout: 10000 })
    await sinDesborde(page)
  })

  test('sopa de letras: se encuentran todas las palabras', async ({ page, request }) => {
    await entrar(page, await nuevoEstudiante(request))
    await empezarJuego(page, 'sopa')
    await expect(page.locator('.sopa')).toBeVisible()
    const palabras = await page.locator('.palabras-lista li').allTextContents()
    const celdas = await page.locator('.sopa button').evaluateAll(bs => bs.map(b => b.textContent ?? ''))
    const n = Math.round(Math.sqrt(celdas.length))
    const dirs = [[0, 1], [1, 0], [1, 1], [1, -1], [0, -1], [-1, 0], [-1, -1], [-1, 1]]
    for (const w of palabras) {
      let hecho = false
      for (let f = 0; f < n && !hecho; f++) for (let c = 0; c < n && !hecho; c++) for (const [df, dc] of dirs) {
        const fin = [f + df * (w.length - 1), c + dc * (w.length - 1)]
        if (fin[0] < 0 || fin[0] >= n || fin[1] < 0 || fin[1] >= n) continue
        if ([...w].every((ch, i) => celdas[(f + df * i) * n + c + dc * i] === ch)) {
          await page.locator('.sopa button').nth(f * n + c).click()
          await page.locator('.sopa button').nth(fin[0] * n + fin[1]).click()
          hecho = true
          break
        }
      }
      expect(hecho, `palabra ${w} en la cuadrícula`).toBe(true)
    }
    await expect(page.getByRole('heading', { name: /Increíble|Muy bien|Buen intento/ })).toBeVisible()
    await sinDesborde(page)
  })

  test('completar refranes: se responde y se muestra el significado', async ({ page, request }) => {
    await entrar(page, await nuevoEstudiante(request))
    const r = await page.request.get('/api/refranes?ciclo=Primero&tamano=50', { headers: await cabecera(page) })
    const textos: string[] = (await r.json()).items.map((x: { texto: string }) => x.texto)
    await empezarJuego(page, 'refranes')
    await expect(page.locator('.refran-hueco')).toBeVisible()
    const rondas = Number((await page.getByRole('progressbar').first().getAttribute('aria-label'))!.match(/de (\d+)/)![1])
    for (let i = 0; i < rondas; i++) {
      const prefijo = await page.locator('.refran-hueco').evaluate(el => {
        let t = ''
        for (const n of Array.from(el.childNodes)) { if (n instanceof HTMLElement && n.classList.contains('hueco')) break; t += n.textContent }
        return t.replace('“', '')
      })
      const ops = await page.locator('.silabas button.ficha').allTextContents()
      const correcta = ops.find(o => textos.some(t => t.startsWith(prefijo + o)))!
      expect(correcta, `opción correcta tras "${prefijo}"`).toBeTruthy()
      await page.getByRole('button', { name: correcta, exact: true }).click()
      await expect(page.getByText('¡Muy bien!')).toBeVisible()
      await expect(page.getByText('Significa:').last()).toBeVisible()
      await page.getByRole('button', { name: /Siguiente|Terminar/ }).click()
    }
    await expect(page.getByRole('heading', { name: '¡Increíble!' })).toBeVisible()
    await sinDesborde(page)
  })

  test('escritura guiada: reintento y terminar', async ({ page, request }) => {
    await entrar(page, await nuevoEstudiante(request))
    await empezarJuego(page, 'escritura')
    await expect(page.getByLabel('Tu palabra')).toBeVisible()
    for (let i = 0; i < 5; i++) {
      const pista = (await page.getByText(/^Pista:/).locator('strong').textContent())!
      if (i === 0) {
        await page.getByLabel('Tu palabra').fill('zzz')
        await page.getByRole('button', { name: 'Revisar' }).click()
        await expect(page.getByText(/Inténtalo otra vez/)).toBeVisible()
      }
      await page.getByLabel('Tu palabra').fill(pista.replace(/ · /g, '').toUpperCase())
      await page.getByRole('button', { name: 'Revisar' }).click()
      await expect(page.getByText(/Muy bien escrito/)).toBeVisible()
      await page.getByRole('button', { name: /Siguiente|Terminar/ }).click()
    }
    await expect(page.getByRole('heading', { name: /Increíble|Muy bien|Buen intento/ })).toBeVisible()
    await sinDesborde(page)
    await page.goto('/progreso')
    await expect(page.getByRole('cell', { name: /Escribe la palabra/ })).toBeVisible()
  })

  test('el menú de juegos muestra el avance y sugiere probar los que no se han jugado', async ({ page, request }) => {
    await entrar(page, await nuevoEstudiante(request))
    await page.goto('/juegos')
    await expect(page.getByText('✨ ¡Nuevo para ti!')).toHaveCount(5)
    await sinDesborde(page)
  })
})
