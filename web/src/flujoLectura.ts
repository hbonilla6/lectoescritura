import { useState } from 'react'
import { api } from './api'
import { useProgreso } from './progreso'
import type { Pregunta, TipoContenido } from './types'

export type Fase = 'leyendo' | 'cargando' | 'preguntas' | 'fin'

/**
 * Flujo de un cuento o poema: leer → (preguntas) → resultado.
 * Al terminar de leer se guarda la lectura; si no hay preguntas se va directo al resultado.
 */
export function useFlujoLectura(tipo: Extract<TipoContenido, 'Cuento' | 'Poema'>, id: number) {
  const { marcarLeido } = useProgreso()
  const [fase, setFase] = useState<Fase>('leyendo')
  const [preguntas, setPreguntas] = useState<Pregunta[]>([])
  const [aciertos, setAciertos] = useState(0)
  const [errorGuardado, setErrorGuardado] = useState(false)

  async function terminarDeLeer() {
    if (fase !== 'leyendo') return
    setFase('cargando')
    marcarLeido(tipo, id).catch(() => setErrorGuardado(true))
    try {
      const p = await api.get<Pregunta[]>(`/api/preguntas?tipo=${tipo}&contenidoId=${id}`)
      setPreguntas(p)
      setFase(p.length > 0 ? 'preguntas' : 'fin')
    } catch {
      setFase('fin') // sin preguntas disponibles, igual se celebra la lectura
    }
  }

  const preguntasTerminadas = (a: number) => { setAciertos(a); setFase('fin') }
  const repetir = () => { setFase('leyendo'); setAciertos(0); setPreguntas([]) }

  return { fase, preguntas, aciertos, errorGuardado, terminarDeLeer, preguntasTerminadas, repetir }
}
