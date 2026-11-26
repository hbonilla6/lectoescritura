import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from './api'

export interface Carga<T> { datos: T | null; error: string | null; cargando: boolean; recargar: () => void }

/** Carga datos al montar y cada vez que cambian las dependencias; ignora respuestas viejas. */
export function useCarga<T>(fn: () => Promise<T>, deps: unknown[]): Carga<T> {
  const [datos, setDatos] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cargando, setCargando] = useState(true)
  const [tick, setTick] = useState(0)
  const ultima = useRef(0)

  useEffect(() => {
    const mia = ++ultima.current
    setCargando(true)
    setError(null)
    fn().then(
      d => { if (mia === ultima.current) { setDatos(d); setCargando(false) } },
      e => { if (mia === ultima.current) { setError(mensaje(e)); setCargando(false) } },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])

  const recargar = useCallback(() => setTick(t => t + 1), [])
  return { datos, error, cargando, recargar }
}

export function mensaje(e: unknown): string {
  if (e instanceof ApiError) return e.detalles.length ? `${e.message} ${e.detalles.join(' ')}` : e.message
  return 'Algo salió mal. Intenta de nuevo.'
}

/** Ciclo sugerido según el grado ("1°" a "3°" = primero, "4°" a "6°" = segundo). */
export function cicloDeGrado(grado: string | null | undefined): 'Primero' | 'Segundo' {
  const n = parseInt(grado ?? '', 10)
  return n >= 4 ? 'Segundo' : 'Primero'
}
