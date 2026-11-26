import type { Palabra, Refran } from '../types'

export type Rng = () => number

/** Baraja una copia del arreglo (Fisher-Yates). */
export function barajar<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Mayúsculas sin tildes (conserva la ñ) para la sopa de letras. */
export function normalizarLetras(s: string): string {
  return s
    .toLocaleUpperCase('es')
    .replace(/Ñ/g, '\u0001')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\u0001/g, 'Ñ')
    .replace(/[^A-ZÑ]/g, '')
}

// ---------- Formar palabras con sílabas ----------

export interface RondaSilabas { palabra: Palabra; silabas: string[]; baraja: string[] }

export function rondaSilabas(p: Palabra, rng: Rng = Math.random): RondaSilabas {
  const silabas = p.silabas.split('-')
  let baraja = barajar(silabas, rng)
  // Si la baraja quedó igual a la respuesta, se rota para que el niño tenga algo que ordenar.
  if (silabas.length > 1 && baraja.join('-') === silabas.join('-')) baraja = [...baraja.slice(1), baraja[0]]
  return { palabra: p, silabas, baraja }
}

export function formaPalabra(elegidas: string[], r: RondaSilabas): boolean {
  return elegidas.length === r.silabas.length && elegidas.every((s, i) => s === r.silabas[i])
}

// ---------- Memoria ----------

export interface Carta { id: string; parId: number; tipo: 'palabra' | 'pista'; texto: string; imagenUrl: string | null }

/** Cada palabra forma un par: la palabra escrita y su imagen (o, sin imagen, sus sílabas). */
export function crearCartas(palabras: Palabra[], rng: Rng = Math.random): Carta[] {
  const cartas: Carta[] = palabras.flatMap(p => [
    { id: `${p.id}a`, parId: p.id, tipo: 'palabra' as const, texto: p.texto, imagenUrl: null },
    { id: `${p.id}b`, parId: p.id, tipo: 'pista' as const, texto: p.silabas.replace(/-/g, ' · '), imagenUrl: p.imagenUrl },
  ])
  return barajar(cartas, rng)
}

// ---------- Sopa de letras ----------

export interface Ubicada { palabra: string; fila: number; col: number; df: number; dc: number }
export interface Sopa { tam: number; celdas: string[][]; ubicadas: Ubicada[]; omitidas: string[] }

const ALFABETO = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'

/**
 * Coloca las palabras en una cuadrícula. dificil=false usa solo horizontal y vertical;
 * dificil=true agrega diagonales. Las palabras que no caben se devuelven en `omitidas`.
 */
export function generarSopa(palabras: string[], tam: number, dificil: boolean, rng: Rng = Math.random): Sopa {
  const celdas: string[][] = Array.from({ length: tam }, () => Array<string>(tam).fill(''))
  const dirs = dificil ? [[0, 1], [1, 0], [1, 1], [1, -1]] : [[0, 1], [1, 0]]
  const ubicadas: Ubicada[] = []
  const omitidas: string[] = []

  const limpias = [...new Set(palabras.map(normalizarLetras).filter(Boolean))].sort((a, b) => b.length - a.length)
  for (const w of limpias) {
    let puesta = false
    if (w.length <= tam) {
      for (let intento = 0; intento < 200 && !puesta; intento++) {
        const [df, dc] = dirs[Math.floor(rng() * dirs.length)]
        const fila = Math.floor(rng() * tam)
        const col = Math.floor(rng() * tam)
        const fin = [fila + df * (w.length - 1), col + dc * (w.length - 1)]
        if (fin[0] < 0 || fin[0] >= tam || fin[1] < 0 || fin[1] >= tam) continue
        let cabe = true
        for (let i = 0; i < w.length && cabe; i++) {
          const c = celdas[fila + df * i][col + dc * i]
          cabe = c === '' || c === w[i]
        }
        if (!cabe) continue
        for (let i = 0; i < w.length; i++) celdas[fila + df * i][col + dc * i] = w[i]
        ubicadas.push({ palabra: w, fila, col, df, dc })
        puesta = true
      }
    }
    if (!puesta) omitidas.push(w)
  }
  for (const f of celdas)
    for (let c = 0; c < tam; c++) if (f[c] === '') f[c] = ALFABETO[Math.floor(rng() * ALFABETO.length)]
  return { tam, celdas, ubicadas, omitidas }
}

/** Celdas [fila, col] que ocupa una palabra ubicada. */
export function celdasDe(u: Ubicada): [number, number][] {
  return Array.from({ length: u.palabra.length }, (_, i) => [u.fila + u.df * i, u.col + u.dc * i])
}

/** ¿La selección (de a a b) coincide con alguna palabra ubicada, en cualquier sentido? */
export function palabraSeleccionada(sopa: Sopa, a: [number, number], b: [number, number]): Ubicada | undefined {
  return sopa.ubicadas.find(u => {
    const c = celdasDe(u)
    const ini = c[0], fin = c[c.length - 1]
    return (ini[0] === a[0] && ini[1] === a[1] && fin[0] === b[0] && fin[1] === b[1]) ||
           (ini[0] === b[0] && ini[1] === b[1] && fin[0] === a[0] && fin[1] === a[1])
  })
}

// ---------- Completar refranes ----------

export interface RondaRefran { refran: Refran; partes: [string, string]; correcta: string; opciones: string[] }

/** Oculta la palabra más larga del refrán (mínimo 4 letras) y ofrece 3 opciones. */
export function rondaRefran(r: Refran, otros: Refran[], rng: Rng = Math.random): RondaRefran | null {
  const tokens = r.texto.split(/(\s+)/)
  let idx = -1
  let largo = 3
  tokens.forEach((t, i) => {
    const limpia = t.replace(/[^\p{L}]/gu, '')
    if (limpia.length > largo) { largo = limpia.length; idx = i }
  })
  if (idx < 0) return null

  const token = tokens[idx]
  const correcta = token.replace(/[^\p{L}]/gu, '')
  const antes = tokens.slice(0, idx).join('') + token.slice(0, token.indexOf(correcta))
  const despues = token.slice(token.indexOf(correcta) + correcta.length) + tokens.slice(idx + 1).join('')

  const distractores = barajar(
    [...new Set(otros.filter(o => o.id !== r.id).flatMap(o => o.texto.split(/\s+/).map(t => t.replace(/[^\p{L}]/gu, ''))))]
      .filter(w => w.length > 3 && w.toLocaleLowerCase('es') !== correcta.toLocaleLowerCase('es')),
    rng,
  ).slice(0, 2)
  if (distractores.length < 2) return null
  return { refran: r, partes: [antes, despues], correcta, opciones: barajar([correcta, ...distractores], rng) }
}

// ---------- Escritura guiada ----------

/** Compara lo escrito con la palabra: cuenta letras bien puestas. Las tildes importan. */
export function revisarEscritura(escrito: string, palabra: string): { correcto: boolean; aciertos: number } {
  const a = escrito.trim().normalize('NFC').toLocaleLowerCase('es')
  const b = palabra.normalize('NFC').toLocaleLowerCase('es')
  let aciertos = 0
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] === b[i]) aciertos++
  return { correcto: a === b, aciertos }
}

// ---------- Puntaje ----------

/** 10 puntos por acierto; los errores restan 2 sin bajar de 0. */
export function puntaje(aciertos: number, errores: number): number {
  return Math.max(0, aciertos * 10 - errores * 2)
}
