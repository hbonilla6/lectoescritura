import type { ResumenProgreso, TipoJuego } from './types'

/** Estrellas por resultado: terminar siempre da al menos una; 3 si casi todo está bien. */
export function estrellasDe(aciertos: number, total: number): 1 | 2 | 3 {
  if (total <= 0) return 3
  const r = aciertos / total
  return r >= 0.85 ? 3 : r >= 0.6 ? 2 : 1
}

/** Estrellas de una partida de juego (aciertos contra errores). */
export function estrellasDeJuego(aciertos: number, errores: number): 1 | 2 | 3 {
  return estrellasDe(aciertos, aciertos + errores)
}

/** Total de estrellas ganadas: una por cada texto leído y una por cada partida terminada. */
export function totalEstrellas(r: ResumenProgreso | null): number {
  if (!r) return 0
  return r.lecturasCompletadas + r.juegos.reduce((s, j) => s + j.partidas, 0)
}

export interface Insignia { id: string; icono: string; nombre: string; descripcion: string; actual: number; meta: number; lograda: boolean }

const TODOS_LOS_JUEGOS: TipoJuego[] = ['Silabas', 'Memoria', 'SopaDeLetras', 'CompletarRefranes', 'EscrituraGuiada']

export function insignias(r: ResumenProgreso | null): Insignia[] {
  const lecturas = r?.lecturasCompletadas ?? 0
  const partidas = r?.juegos.reduce((s, j) => s + j.partidas, 0) ?? 0
  const juegosProbados = new Set(r?.juegos.filter(j => j.partidas > 0).map(j => j.juego)).size
  const def = (id: string, icono: string, nombre: string, descripcion: string, actual: number, meta: number): Insignia =>
    ({ id, icono, nombre, descripcion, actual: Math.min(actual, meta), meta, lograda: actual >= meta })
  return [
    def('primera', '🌱', 'Primer paso', 'Lee tu primer texto', lecturas, 1),
    def('cuentos', '📖', 'Cuentacuentos', 'Lee 3 cuentos', r?.cuentosLeidos ?? 0, 3),
    def('poemas', '🎶', 'Poeta', 'Lee 3 poemas', r?.poemasLeidos ?? 0, 3),
    def('refranes', '💡', 'Sabio', 'Entiende 3 refranes', r?.refranesLeidos ?? 0, 3),
    def('lector', '📚', 'Gran lector', 'Lee 10 textos', lecturas, 10),
    def('jugador', '🎮', 'Jugador', 'Termina tu primer juego', partidas, 1),
    def('explorador', '🧭', 'Explorador', `Prueba los ${TODOS_LOS_JUEGOS.length} juegos`, juegosProbados, TODOS_LOS_JUEGOS.length),
    def('campeon', '🏆', 'Campeón', 'Termina 10 partidas', partidas, 10),
  ]
}

export const JUEGOS_ORDEN: TipoJuego[] = TODOS_LOS_JUEGOS

/** El juego que menos ha jugado el niño (para sugerirle uno distinto al terminar), distinto de `actual`. */
export function juegoSugerido(r: ResumenProgreso | null, actual: TipoJuego): TipoJuego {
  const partidas = (j: TipoJuego) => r?.juegos.find(x => x.juego === j)?.partidas ?? 0
  const otros = TODOS_LOS_JUEGOS.filter(j => j !== actual)
  return otros.reduce((mejor, j) => (partidas(j) < partidas(mejor) ? j : mejor), otros[0])
}

/** Primer elemento no leído que no sea el actual. */
export function elegirSiguiente<T extends { id: number }>(items: T[], leido: (id: number) => boolean, excluirId?: number): T | null {
  return items.find(i => i.id !== excluirId && !leido(i.id)) ?? null
}
