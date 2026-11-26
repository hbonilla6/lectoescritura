import { describe, expect, it } from 'vitest'
import { elegirSiguiente, estrellasDe, estrellasDeJuego, insignias, juegoSugerido, totalEstrellas } from './recompensas'
import type { ResumenProgreso } from './types'

const resumen = (p: Partial<ResumenProgreso> = {}): ResumenProgreso =>
  ({ lecturasCompletadas: 0, cuentosLeidos: 0, poemasLeidos: 0, refranesLeidos: 0, juegos: [], ...p })

describe('estrellas', () => {
  it('terminar siempre da al menos una y acertar casi todo da tres', () => {
    expect(estrellasDe(0, 3)).toBe(1)
    expect(estrellasDe(2, 3)).toBe(2)
    expect(estrellasDe(3, 3)).toBe(3)
    expect(estrellasDe(0, 0)).toBe(3) // sin preguntas no se castiga
    expect(estrellasDeJuego(5, 0)).toBe(3)
    expect(estrellasDeJuego(3, 3)).toBe(1)
  })
  it('suma lecturas y partidas', () => {
    expect(totalEstrellas(null)).toBe(0)
    expect(totalEstrellas(resumen({ lecturasCompletadas: 2, juegos: [{ juego: 'Silabas', partidas: 3, mejorPuntaje: 50, promedio: 40 }] }))).toBe(5)
  })
})

describe('insignias', () => {
  it('muestran el avance y marcan las logradas', () => {
    const r = resumen({ lecturasCompletadas: 4, cuentosLeidos: 3, poemasLeidos: 1, juegos: [{ juego: 'Memoria', partidas: 1, mejorPuntaje: 30, promedio: 30 }] })
    const por = Object.fromEntries(insignias(r).map(i => [i.id, i]))
    expect(por.primera.lograda).toBe(true)
    expect(por.cuentos.lograda).toBe(true)
    expect(por.poemas).toMatchObject({ lograda: false, actual: 1, meta: 3 })
    expect(por.jugador.lograda).toBe(true)
    expect(por.explorador).toMatchObject({ actual: 1, meta: 5, lograda: false })
  })
  it('sin progreso nada está logrado y no falla con null', () => {
    expect(insignias(null).every(i => !i.lograda)).toBe(true)
  })
})

describe('sugerencias', () => {
  it('sugiere el juego menos jugado y distinto del actual', () => {
    const r = resumen({ juegos: [
      { juego: 'Silabas', partidas: 5, mejorPuntaje: 0, promedio: 0 }, { juego: 'Memoria', partidas: 2, mejorPuntaje: 0, promedio: 0 },
      { juego: 'SopaDeLetras', partidas: 1, mejorPuntaje: 0, promedio: 0 }, { juego: 'CompletarRefranes', partidas: 3, mejorPuntaje: 0, promedio: 0 }] })
    expect(juegoSugerido(r, 'Silabas')).toBe('EscrituraGuiada') // nunca jugado
    expect(juegoSugerido(r, 'EscrituraGuiada')).toBe('SopaDeLetras')
  })
  it('el siguiente texto es el primero sin leer y no el actual', () => {
    const items = [{ id: 1 }, { id: 2 }, { id: 3 }]
    expect(elegirSiguiente(items, id => id === 1, 2)?.id).toBe(3)
    expect(elegirSiguiente(items, () => true, 2)).toBeNull()
    expect(elegirSiguiente(items, () => false)?.id).toBe(1)
  })
})
