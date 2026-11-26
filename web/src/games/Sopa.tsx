import { useState } from 'react'
import { Barra } from '../components/Divertidos'
import type { Palabra } from '../types'
import { celdasDe, generarSopa, normalizarLetras, palabraSeleccionada } from './logic'

export default function Sopa({ palabras, nivel, fin }: { palabras: Palabra[]; nivel: number; fin: (a: number, e: number) => void }) {
  const [sopa] = useState(() => generarSopa(palabras.map(p => p.texto), 6 + nivel * 2, nivel >= 3))
  const [inicio, setInicio] = useState<[number, number] | null>(null)
  const [halladas, setHalladas] = useState<string[]>([])
  const [errores, setErrores] = useState(0)
  const [msg, setMsg] = useState('')

  const celdasHalladas = new Set(sopa.ubicadas.filter(u => halladas.includes(u.palabra)).flatMap(u => celdasDe(u).map(([f, c]) => `${f},${c}`)))

  function tocar(f: number, c: number) {
    if (!inicio) { setInicio([f, c]); setMsg(''); return }
    const u = palabraSeleccionada(sopa, inicio, [f, c])
    setInicio(null)
    if (u && !halladas.includes(u.palabra)) {
      const h = [...halladas, u.palabra]
      setHalladas(h)
      setMsg(`¡Encontraste ${u.palabra}! ✔`)
      if (h.length === sopa.ubicadas.length) setTimeout(() => fin(h.length, errores), 700)
    } else if (!u) {
      setErrores(e => e + 1)
      setMsg('Esa no es una palabra de la lista. Toca la primera y la última letra.')
    }
  }

  return (
    <>
      <Barra texto={`Palabras encontradas: ${halladas.length} de ${sopa.ubicadas.length}`} hechos={halladas.length} total={sopa.ubicadas.length} />
      <p>Toca la <strong>primera</strong> y la <strong>última</strong> letra de cada palabra.</p>
      <ul className="palabras-lista" aria-label="Palabras por encontrar">
        {sopa.ubicadas.map(u => <li key={u.palabra} className={halladas.includes(u.palabra) ? 'hallada' : ''}>{u.palabra}</li>)}
      </ul>
      <div className="sopa" style={{ gridTemplateColumns: `repeat(${sopa.tam}, 1fr)` }} role="group" aria-label="Sopa de letras">
        {sopa.celdas.flatMap((fila, f) => fila.map((letra, c) => {
          const clase = celdasHalladas.has(`${f},${c}`) ? 'hallada' : inicio && inicio[0] === f && inicio[1] === c ? 'inicio' : ''
          return <button key={`${f},${c}`} className={clase} onClick={() => tocar(f, c)} aria-label={`Fila ${f + 1}, columna ${c + 1}: ${letra}`}>{letra}</button>
        }))}
      </div>
      <p role="status">{msg}</p>
      {sopa.omitidas.length > 0 && <small>No cupieron: {sopa.omitidas.map(w => normalizarLetras(w)).join(', ')}</small>}
    </>
  )
}
