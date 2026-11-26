import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import BarraLectura from '../components/BarraLectura'
import FinLectura from '../components/FinLectura'
import PreguntasPaso from '../components/PreguntasPaso'
import VozAlta from '../components/VozAlta'
import { Cargando, ErrorMsg } from '../components/ui'
import { useFlujoLectura } from '../flujoLectura'
import { useCarga } from '../hooks'
import type { Poema as PoemaT } from '../types'

export default function VisorPoema() {
  const id = Number(useParams().id)
  return <Poema key={id} id={id} />
}

function Poema({ id }: { id: number }) {
  const { datos: p, error, cargando, recargar } = useCarga(() => api.get<PoemaT>(`/api/poemas/${id}`), [id])
  const flujo = useFlujoLectura('Poema', id)

  if (cargando) return <Cargando />
  if (error || !p) return <ErrorMsg texto={error ?? 'No se encontró el poema.'} reintentar={recargar} />

  return (
    <div className="sec-poemas">
      <p><Link to="/poemas">← Volver a los poemas</Link></p>
      <h1>{p.titulo}</h1>
      <p>Por {p.autor}</p>

      {flujo.fase === 'leyendo' && (
        <>
          <BarraLectura />
          <div className="poema">{p.texto}</div>
          <div className="pasador">
            <VozAlta texto={`${p.titulo}. ${p.texto}`} />
            <button className="btn principal grande" onClick={flujo.terminarDeLeer}>¡Terminé! 🎉</button>
          </div>
        </>
      )}
      {flujo.fase === 'cargando' && <Cargando texto="¡Muy bien! Preparando lo que sigue…" />}
      {flujo.fase === 'preguntas' && <PreguntasPaso preguntas={flujo.preguntas} onTerminar={flujo.preguntasTerminadas} />}
      {flujo.fase === 'fin' && (
        <FinLectura tipo="Poema" id={id} titulo={p.titulo} aciertos={flujo.aciertos} total={flujo.preguntas.length}
          errorGuardado={flujo.errorGuardado} onRepetir={flujo.repetir} />
      )}
    </div>
  )
}
