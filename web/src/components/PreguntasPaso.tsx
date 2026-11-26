import { useState } from 'react'
import { api } from '../api'
import { mensaje } from '../hooks'
import type { Pregunta, RespuestaResultado } from '../types'
import { BarraRonda } from './Divertidos'

const ACIERTOS = ['¡Muy bien! 🎉', '¡Correcto! 👏', '¡Exacto! 🌟', '¡Eso es! 💪']
const ERRORES = ['Casi. La respuesta correcta está en verde. 💚', '¡No pasa nada! Mira la respuesta en verde. 💚']

/** Preguntas de comprensión una por una: responde, ve si acertó y sigue con "Continuar". */
export default function PreguntasPaso({ preguntas, onTerminar }: { preguntas: Pregunta[]; onTerminar: (aciertos: number) => void }) {
  const [i, setI] = useState(0)
  const [elegida, setElegida] = useState<number | null>(null)
  const [res, setRes] = useState<RespuestaResultado | null>(null)
  const [aciertos, setAciertos] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const p = preguntas[i]
  const ultima = i === preguntas.length - 1

  async function responder(id: number) {
    if (res) return
    setElegida(id); setError(null)
    try {
      const r = await api.post<RespuestaResultado>(`/api/preguntas/${p.id}/responder`, { opcionId: id })
      setRes(r)
      if (r.correcta) setAciertos(a => a + 1)
    } catch (e) { setError(mensaje(e)); setElegida(null) }
  }

  function continuar() {
    if (ultima) { onTerminar(aciertos); return }
    setI(i + 1); setElegida(null); setRes(null)
  }

  return (
    <section aria-labelledby="t-preguntas">
      <h2 id="t-preguntas">¿Qué entendiste?</h2>
      <BarraRonda actual={i + 1} total={preguntas.length} etiqueta="Pregunta" />
      <div className="caja pregunta" key={p.id}>
        <p style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>{p.enunciado}</p>
        <div className="opciones">
          {p.opciones.map(o => {
            const clase = !res ? '' : o.id === res.opcionCorrectaId || (res.correcta && o.id === elegida) ? 'correcta' : o.id === elegida ? 'incorrecta' : ''
            return <button key={o.id} className={`btn opcion-btn ${clase}`} disabled={!!res} onClick={() => responder(o.id)}>{o.texto}</button>
          })}
        </div>
        {res && <p className="retro" role="status">{res.correcta ? ACIERTOS[i % ACIERTOS.length] : ERRORES[i % ERRORES.length]}</p>}
        {error && <p role="alert" className="caja error">{error}</p>}
        {res && <button className="btn principal grande ancho" autoFocus onClick={continuar}>{ultima ? 'Ver mi resultado ⭐' : 'Continuar →'}</button>}
      </div>
    </section>
  )
}
