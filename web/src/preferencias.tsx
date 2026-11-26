import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

interface Prefs {
  escala: number
  modoLectura: boolean
  subir: () => void
  bajar: () => void
  alternarModo: () => void
}

const Ctx = createContext<Prefs | null>(null)
const CLAVE = 'lecto.prefs'
const MIN = 1, MAX = 1.8, PASO = 0.2

function leer(): { escala: number; modoLectura: boolean } {
  try {
    const p = JSON.parse(localStorage.getItem(CLAVE) ?? '{}')
    const escala = typeof p.escala === 'number' ? Math.min(MAX, Math.max(MIN, p.escala)) : MIN
    return { escala, modoLectura: p.modoLectura === true }
  } catch {
    return { escala: MIN, modoLectura: false }
  }
}

/** Tamaño de letra y modo lectura: son preferencias de cada dispositivo. */
export function PreferenciasProvider({ children }: { children: ReactNode }) {
  const [p, setP] = useState(leer)

  useEffect(() => {
    document.documentElement.style.setProperty('--escala', String(p.escala))
    document.documentElement.dataset.lectura = p.modoLectura ? 'si' : 'no'
    try { localStorage.setItem(CLAVE, JSON.stringify(p)) } catch { /* sin almacenamiento */ }
  }, [p])

  const valor = useMemo<Prefs>(() => ({
    ...p,
    subir: () => setP(x => ({ ...x, escala: Math.min(MAX, +(x.escala + PASO).toFixed(1)) })),
    bajar: () => setP(x => ({ ...x, escala: Math.max(MIN, +(x.escala - PASO).toFixed(1)) })),
    alternarModo: () => setP(x => ({ ...x, modoLectura: !x.modoLectura })),
  }), [p])

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

export function usePrefs() {
  const c = useContext(Ctx)
  if (!c) throw new Error('usePrefs debe usarse dentro de PreferenciasProvider')
  return c
}
