import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from './api'
import { useAuth } from './auth'
import { totalEstrellas } from './recompensas'
import type { ResumenProgreso, TipoContenido } from './types'

interface Ctx {
  resumen: ResumenProgreso | null
  estrellas: number
  leido: (tipo: TipoContenido, id: number) => boolean
  marcarLeido: (tipo: TipoContenido, id: number) => Promise<void>
  recargar: () => void
}

const Vacio: Ctx = { resumen: null, estrellas: 0, leido: () => false, marcarLeido: async () => {}, recargar: () => {} }
const Contexto = createContext<Ctx>(Vacio)
const clave = (t: TipoContenido, id: number) => `${t}:${id}`

/** Qué ha leído y ganado el estudiante. Para el personal no hace nada. */
export function ProgresoProvider({ children }: { children: ReactNode }) {
  const { usuario, tieneRol } = useAuth()
  const esEstudiante = !!usuario && tieneRol('Estudiante')
  const [lecturas, setLecturas] = useState<Set<string>>(new Set())
  const [resumen, setResumen] = useState<ResumenProgreso | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!esEstudiante) { setLecturas(new Set()); setResumen(null); return }
    let activo = true
    Promise.all([
      api.get<{ tipo: TipoContenido; contenidoId: number }[]>('/api/progreso/lecturas'),
      api.get<ResumenProgreso>('/api/progreso/mio'),
    ]).then(([l, r]) => {
      if (!activo) return
      setLecturas(new Set(l.map(x => clave(x.tipo, x.contenidoId))))
      setResumen(r)
    }).catch(() => { /* sin progreso la app sigue funcionando, solo sin marcas de "leído" */ })
    return () => { activo = false }
  }, [esEstudiante, usuario?.id, tick])

  const recargar = useCallback(() => setTick(t => t + 1), [])
  const leido = useCallback((t: TipoContenido, id: number) => lecturas.has(clave(t, id)), [lecturas])

  const marcarLeido = useCallback(async (t: TipoContenido, id: number) => {
    if (lecturas.has(clave(t, id))) return
    setLecturas(s => new Set(s).add(clave(t, id))) // se ve al instante
    try {
      await api.post('/api/progreso/lecturas', { tipo: t, contenidoId: id })
      recargar()
    } catch (e) {
      setLecturas(s => { const n = new Set(s); n.delete(clave(t, id)); return n })
      throw e
    }
  }, [lecturas, recargar])

  const valor = useMemo<Ctx>(() => ({ resumen, estrellas: totalEstrellas(resumen), leido, marcarLeido, recargar }),
    [resumen, leido, marcarLeido, recargar])
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useProgreso() { return useContext(Contexto) }
