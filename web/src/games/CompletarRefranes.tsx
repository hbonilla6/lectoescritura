import { useState } from 'react'
import { BarraRonda } from '../components/Divertidos'
import type { Refran } from '../types'
import { rondaRefran, type RondaRefran } from './logic'

export default function CompletarRefranes({ refranes, fin }: { refranes: Refran[]; fin: (a: number, e: number) => void }) {
  const [rondas] = useState<RondaRefran[]>(() =>
    refranes.map(r => rondaRefran(r, refranes)).filter((r): r is RondaRefran => r !== null).slice(0, 5))
  const [i, setI] = useState(0)
  const [elegida, setElegida] = useState<string | null>(null)
  const [aciertos, setAciertos] = useState(0)
  const [errores, setErrores] = useState(0)

  if (rondas.length === 0)
    return <p role="alert" className="caja error">Estos refranes son muy cortos para el juego. Pídele a tu docente que agregue más.</p>

  const r = rondas[i]
  const ok = elegida === r.correcta

  function elegir(o: string) {
    if (elegida) return
    setElegida(o)
    if (o === r.correcta) setAciertos(a => a + 1)
    else setErrores(e => e + 1)
  }
  function siguiente() {
    const a = aciertos, e = errores
    if (i + 1 >= rondas.length) fin(a, e)
    else { setI(i + 1); setElegida(null) }
  }

  return (
    <>
      <BarraRonda actual={i + 1} total={rondas.length} etiqueta="Refrán" />
      <p className="refran-hueco">
        “{r.partes[0]}<span className="hueco">{elegida ?? ''}</span>{r.partes[1]}”
      </p>
      <p>¿Qué palabra falta?</p>
      <div className="silabas">
        {r.opciones.map(o => (
          <button key={o} className={`ficha ${elegida && o === r.correcta ? 'armada' : ''}`} disabled={!!elegida} onClick={() => elegir(o)}>{o}</button>
        ))}
      </div>
      {elegida && (
        <div className={`caja ${ok ? 'ok' : 'error'}`} role="status">
          <p>{ok ? '¡Muy bien! 🎉' : `Casi. Faltaba “${r.correcta}”.`}</p>
          <p><strong>Significa:</strong> {r.refran.significado}</p>
          <button className="btn principal" onClick={siguiente}>{i + 1 >= rondas.length ? 'Terminar' : 'Siguiente'}</button>
        </div>
      )}
    </>
  )
}
