import { useState, type FormEvent } from 'react'
import { BarraRonda } from '../components/Divertidos'
import VozAlta from '../components/VozAlta'
import type { Palabra } from '../types'
import { revisarEscritura } from './logic'

const MAX_INTENTOS = 2

export default function Escritura({ palabras, nivel, fin }: { palabras: Palabra[]; nivel: number; fin: (a: number, e: number) => void }) {
  const [i, setI] = useState(0)
  const [texto, setTexto] = useState('')
  const [intentos, setIntentos] = useState(0)
  const [resuelta, setResuelta] = useState<'bien' | 'mal' | null>(null)
  const [aciertos, setAciertos] = useState(0)
  const [errores, setErrores] = useState(0)
  const [msg, setMsg] = useState('')

  const p = palabras[i]
  const ayuda = nivel === 1 // en nivel fácil se muestran las sílabas

  function revisar(e: FormEvent) {
    e.preventDefault()
    if (resuelta || !texto.trim()) return
    const r = revisarEscritura(texto, p.texto)
    if (r.correcto) {
      setAciertos(a => a + 1)
      setResuelta('bien')
      setMsg('¡Muy bien escrito! ✔')
      return
    }
    setErrores(x => x + 1)
    const n = intentos + 1
    setIntentos(n)
    if (n >= MAX_INTENTOS) {
      setResuelta('mal')
      setMsg(`Se escribe “${p.texto}”.`)
    } else {
      setMsg(`Tienes ${r.aciertos} de ${p.texto.length} letras bien puestas. ¡Inténtalo otra vez!`)
    }
  }

  function siguiente() {
    if (i + 1 >= palabras.length) { fin(aciertos, errores); return }
    setI(i + 1); setTexto(''); setIntentos(0); setResuelta(null); setMsg('')
  }

  return (
    <>
      <BarraRonda actual={i + 1} total={palabras.length} etiqueta="Palabra" />
      <div className="imagen-pista">{p.imagenUrl ? <img src={p.imagenUrl} alt="Pista" /> : '✏️'}</div>
      <p>Escucha la palabra y escríbela.</p>
      <VozAlta texto={p.texto} etiqueta="Escuchar la palabra" />
      {ayuda && <p>Pista: <strong>{p.silabas.replace(/-/g, ' · ')}</strong></p>}
      <form className="formulario" onSubmit={revisar} style={{ marginTop: '1rem' }}>
        <label className="campo"><span>Tu palabra</span>
          <input value={texto} onChange={ev => setTexto(ev.target.value)} disabled={!!resuelta} autoComplete="off" autoCapitalize="none" spellCheck={false} autoFocus />
        </label>
        {!resuelta && <button className="btn principal">Revisar</button>}
      </form>
      <p role="status">{msg}</p>
      {resuelta && <button className="btn principal" onClick={siguiente}>{i + 1 >= palabras.length ? 'Terminar' : 'Siguiente'}</button>}
    </>
  )
}
