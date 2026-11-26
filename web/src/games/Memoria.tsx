import { useEffect, useRef, useState } from 'react'
import { Barra } from '../components/Divertidos'
import type { Palabra } from '../types'
import { crearCartas } from './logic'

export default function Memoria({ palabras, fin }: { palabras: Palabra[]; fin: (a: number, e: number) => void }) {
  const [cartas] = useState(() => crearCartas(palabras))
  const [abiertas, setAbiertas] = useState<string[]>([])
  const [pares, setPares] = useState<Set<number>>(new Set())
  const [errores, setErrores] = useState(0)
  const [bloqueado, setBloqueado] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  function voltear(id: string) {
    if (bloqueado || abiertas.includes(id)) return
    const nuevas = [...abiertas, id]
    setAbiertas(nuevas)
    if (nuevas.length < 2) return
    const [a, b] = nuevas.map(x => cartas.find(c => c.id === x)!)
    if (a.parId === b.parId) {
      const p = new Set(pares).add(a.parId)
      setPares(p)
      setAbiertas([])
      if (p.size === palabras.length) timer.current = setTimeout(() => fin(palabras.length, errores), 600)
    } else {
      setErrores(e => e + 1)
      setBloqueado(true)
      timer.current = setTimeout(() => { setAbiertas([]); setBloqueado(false) }, 1000)
    }
  }

  return (
    <>
      <Barra texto={`Pares encontrados: ${pares.size} de ${palabras.length}`} hechos={pares.size} total={palabras.length} />
      <p>Encuentra cada palabra con su pareja (imagen o sílabas).</p>
      <div className="cartas">
        {cartas.map(c => {
          const visible = abiertas.includes(c.id) || pares.has(c.parId)
          return (
            <button key={c.id} className={`carta ${visible ? 'abierta' : ''} ${pares.has(c.parId) ? 'par' : ''}`}
              onClick={() => voltear(c.id)} aria-label={visible ? c.texto : 'Carta boca abajo'} disabled={pares.has(c.parId)}>
              {visible ? (c.imagenUrl ? <img src={c.imagenUrl} alt={c.texto} /> : c.texto) : <span className="dorso" aria-hidden="true">?</span>}
            </button>
          )
        })}
      </div>
    </>
  )
}
