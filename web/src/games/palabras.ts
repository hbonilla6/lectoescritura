import { api, query } from '../api'
import type { Ciclo, Palabra } from '../types'
import { barajar } from './logic'

/** Trae palabras del ciclo con dificultad hasta `nivel`; falla con un mensaje claro si no alcanzan. */
export async function cargarPalabras(ciclo: Ciclo, nivel: number, minimo: number, maximo: number): Promise<Palabra[]> {
  const todas = await api.get<Palabra[]>(`/api/palabras${query({ ciclo, cantidad: 100 })}`)
  const validas = todas.filter(p => p.dificultad <= nivel)
  if (validas.length < minimo)
    throw new Error(`Aún no hay suficientes palabras para este nivel (hay ${validas.length}, se necesitan ${minimo}). Pídele a tu docente que agregue más.`)
  return barajar(validas).slice(0, maximo)
}
