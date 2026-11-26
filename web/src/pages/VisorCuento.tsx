import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import BarraLectura from '../components/BarraLectura'
import { BarraRonda } from '../components/Divertidos'
import FinLectura from '../components/FinLectura'
import PreguntasPaso from '../components/PreguntasPaso'
import VozAlta from '../components/VozAlta'
import { Cargando, ErrorMsg } from '../components/ui'
import { useFlujoLectura } from '../flujoLectura'
import { useCarga } from '../hooks'
import type { CuentoDetalle } from '../types'

export default function VisorCuento() {
  const id = Number(useParams().id)
  // key: al cambiar de cuento se reinicia todo (página, preguntas, resultado).
  return <Cuento key={id} id={id} />
}

function Cuento({ id }: { id: number }) {
  const { datos: c, error, cargando, recargar } = useCarga(() => api.get<CuentoDetalle>(`/api/cuentos/${id}`), [id])
  const flujo = useFlujoLectura('Cuento', id)
  const [i, setI] = useState(0)

  if (cargando) return <Cargando />
  if (error || !c) return <ErrorMsg texto={error ?? 'No se encontró el cuento.'} reintentar={recargar} />

  const total = c.paginas.length
  const ultima = i === total - 1
  const pag = c.paginas[i]

  return (
    <div className="sec-cuentos">
      <p><Link to="/cuentos">← Volver a los cuentos</Link></p>
      <h1>{c.titulo}</h1>

      {flujo.fase === 'leyendo' && (
        <>
          <BarraRonda actual={i + 1} total={total} etiqueta="Página" />
          <BarraLectura />
          <article className="pagina-cuento" key={i} aria-live="polite">
            {pag.ilustracionUrl && <img src={pag.ilustracionUrl} alt="Ilustración del cuento" />}
            <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{pag.texto}</p>
          </article>
          <div className="pasador">
            <button className="btn grande" disabled={i === 0} onClick={() => setI(i - 1)}>← Atrás</button>
            {ultima
              ? <button className="btn principal grande" onClick={flujo.terminarDeLeer}>¡Terminé! 🎉</button>
              : <button className="btn principal grande" onClick={() => setI(i + 1)}>Seguir →</button>}
          </div>
          <VozAlta texto={pag.texto} />
        </>
      )}

      {flujo.fase === 'cargando' && <Cargando texto="¡Muy bien! Preparando lo que sigue…" />}
      {flujo.fase === 'preguntas' && <PreguntasPaso preguntas={flujo.preguntas} onTerminar={flujo.preguntasTerminadas} />}
      {flujo.fase === 'fin' && (
        <FinLectura tipo="Cuento" id={id} titulo={c.titulo} aciertos={flujo.aciertos} total={flujo.preguntas.length}
          errorGuardado={flujo.errorGuardado} onRepetir={() => { flujo.repetir(); setI(0) }} />
      )}
    </div>
  )
}
