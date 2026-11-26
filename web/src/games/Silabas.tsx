import { useState } from 'react'
import { BarraRonda } from '../components/Divertidos'
import VozAlta from '../components/VozAlta'
import type { Palabra } from '../types'
import { formaPalabra, rondaSilabas } from './logic'

export default function Silabas({ palabras, fin }: { palabras: Palabra[]; fin: (a: number, e: number) => void }) {
  const [rondas] = useState(() => palabras.map(p => rondaSilabas(p)))
  const [i, setI] = useState(0)
  const [armada, setArmada] = useState<number[]>([]) // posiciones elegidas dentro de la baraja
  const [aciertos, setAciertos] = useState(0)
  const [errores, setErrores] = useState(0)
  const [msg, setMsg] = useState('')

  const r = rondas[i]
  const elegidas = armada.map(k => r.baraja[k])

  function elegir(k: number) {
    const nueva = [...armada, k]
    const textos = nueva.map(x => r.baraja[x])
    setArmada(nueva)
    if (nueva.length < r.silabas.length) return
    if (formaPalabra(textos, r)) {
      setMsg('¡Muy bien! ✔')
      const a = aciertos + 1
      setAciertos(a)
      setTimeout(() => {
        setMsg('')
        setArmada([])
        if (i + 1 >= rondas.length) fin(a, errores)
        else setI(i + 1)
      }, 700)
    } else {
      setErrores(e => e + 1)
      setMsg('Ese no es el orden. ¡Inténtalo otra vez!')
      setTimeout(() => { setArmada([]); setMsg('') }, 900)
    }
  }

  return (
    <>
      <BarraRonda actual={i + 1} total={rondas.length} etiqueta="Palabra" />
      <div className="imagen-pista" aria-hidden={!r.palabra.imagenUrl}>
        {r.palabra.imagenUrl ? <img src={r.palabra.imagenUrl} alt="Pista" /> : '🔤'}
      </div>
      <p style={{ textAlign: 'center' }}>Toca las sílabas en orden para formar la palabra:</p>
      <p style={{ textAlign: 'center' }}><VozAlta texto={r.palabra.texto} etiqueta="Escuchar la palabra" /></p>
      <div className="silabas" role="group" aria-live="polite" aria-label="Palabra armada">
        {r.silabas.map((_, k) => elegidas[k]
          ? <span key={k} className="ficha armada">{elegidas[k]}</span>
          : <span key={k} className="ficha hueco-ficha" aria-hidden="true" />)}
      </div>
      <div className="silabas">
        {r.baraja.map((s, k) => (
          <button key={k} className="ficha" disabled={armada.includes(k) || armada.length === r.silabas.length} onClick={() => elegir(k)}>{s}</button>
        ))}
      </div>
      <p role="status">{msg}</p>
      <button className="btn" onClick={() => setArmada([])} disabled={armada.length === 0 || armada.length === r.silabas.length}>Borrar</button>
    </>
  )
}
