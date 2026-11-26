import { describe, expect, it } from 'vitest'
import type { Palabra, Refran } from '../types'
import { barajar, celdasDe, crearCartas, formaPalabra, generarSopa, normalizarLetras, palabraSeleccionada, puntaje, revisarEscritura, rondaRefran, rondaSilabas } from './logic'

// Generador determinista para pruebas repetibles.
function semilla(n: number) { return () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296 } }
const pal = (id: number, texto: string, silabas: string): Palabra => ({ id, texto, silabas, ciclo: 'Primero', dificultad: 1, imagenUrl: null })

describe('barajar', () => {
  it('conserva los elementos y no muta el original', () => {
    const o = [1, 2, 3, 4, 5]
    const b = barajar(o, semilla(1))
    expect([...b].sort()).toEqual(o)
    expect(o).toEqual([1, 2, 3, 4, 5])
  })
})

describe('sílabas', () => {
  it('la baraja nunca queda ya resuelta y la respuesta correcta se acepta', () => {
    for (let s = 1; s < 30; s++) {
      const r = rondaSilabas(pal(1, 'mariposa', 'ma-ri-po-sa'), semilla(s))
      expect(r.baraja.join('-')).not.toBe('ma-ri-po-sa')
      expect(formaPalabra(['ma', 'ri', 'po', 'sa'], r)).toBe(true)
      expect(formaPalabra(['ri', 'ma', 'po', 'sa'], r)).toBe(false)
      expect(formaPalabra(['ma', 'ri'], r)).toBe(false)
    }
  })
})

describe('memoria', () => {
  it('crea dos cartas por palabra con el mismo parId', () => {
    const c = crearCartas([pal(1, 'casa', 'ca-sa'), pal(2, 'mesa', 'me-sa')], semilla(3))
    expect(c).toHaveLength(4)
    expect(c.filter(x => x.parId === 1)).toHaveLength(2)
    expect(new Set(c.map(x => x.id)).size).toBe(4)
  })
})

describe('sopa de letras', () => {
  it('normaliza tildes y conserva la ñ', () => {
    expect(normalizarLetras('Canción')).toBe('CANCION')
    expect(normalizarLetras('año')).toBe('AÑO')
    expect(normalizarLetras('la luna')).toBe('LALUNA')
  })
  it('cada palabra ubicada se lee en la cuadrícula', () => {
    for (const dificil of [false, true]) {
      const sopa = generarSopa(['casa', 'mariposa', 'luna', 'escuela'], 10, dificil, semilla(7))
      expect(sopa.ubicadas.length + sopa.omitidas.length).toBe(4)
      for (const u of sopa.ubicadas) expect(celdasDe(u).map(([f, c]) => sopa.celdas[f][c]).join('')).toBe(u.palabra)
      expect(sopa.celdas.flat().every(c => c.length === 1)).toBe(true)
    }
  })
  it('omite palabras que no caben', () => {
    const sopa = generarSopa(['biblioteca'], 5, false, semilla(2))
    expect(sopa.omitidas).toEqual(['BIBLIOTECA'])
  })
  it('detecta la selección en ambos sentidos', () => {
    const sopa = generarSopa(['gato'], 8, false, semilla(4))
    const c = celdasDe(sopa.ubicadas[0])
    expect(palabraSeleccionada(sopa, c[0], c[3])?.palabra).toBe('GATO')
    expect(palabraSeleccionada(sopa, c[3], c[0])?.palabra).toBe('GATO')
    expect(palabraSeleccionada(sopa, c[0], c[2])).toBeUndefined()
  })
})

describe('completar refranes', () => {
  const ref = (id: number, texto: string): Refran => ({ id, texto, significado: 's', ejemplo: 'e', ciclo: 'Primero', tema: 't', valor: 'v', estado: 'Aprobado', observacionRevision: null, generadoConIA: false })
  const todos = [ref(1, 'Más vale tarde que nunca'), ref(2, 'A caballo regalado no se le mira el diente'), ref(3, 'En boca cerrada no entran moscas')]
  it('oculta la palabra más larga y la incluye entre las opciones', () => {
    const r = rondaRefran(todos[0], todos, semilla(5))!
    expect(r.correcta).toBe('tarde')
    expect(r.opciones).toContain('tarde')
    expect(r.opciones).toHaveLength(3)
    expect(r.partes[0] + r.correcta + r.partes[1]).toBe(todos[0].texto)
  })
  it('sin suficientes refranes no hay ronda', () => {
    expect(rondaRefran(todos[0], [todos[0]], semilla(1))).toBeNull()
  })
})

describe('escritura y puntaje', () => {
  it('ignora mayúsculas y espacios pero exige tildes', () => {
    expect(revisarEscritura('  CASA ', 'casa').correcto).toBe(true)
    expect(revisarEscritura('arbol', 'árbol').correcto).toBe(false)
    expect(revisarEscritura('cosa', 'casa').aciertos).toBe(3)
  })
  it('el puntaje no baja de cero', () => {
    expect(puntaje(5, 2)).toBe(46)
    expect(puntaje(0, 9)).toBe(0)
  })
})
