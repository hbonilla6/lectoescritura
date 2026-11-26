import { useState } from 'react'
import { api, query } from '../api'
import { Campo, Cargando, ErrorMsg, Vacio } from '../components/ui'
import { useCarga } from '../hooks'
import type { ReporteEstudiante } from '../types'

const fecha = (s: string | null) => (s ? new Date(s).toLocaleDateString('es-SV') : '—')

export default function Reporte() {
  const [grado, setGrado] = useState('')
  const [seccion, setSeccion] = useState('')
  const { datos, error, cargando, recargar } = useCarga(
    () => api.get<ReporteEstudiante[]>(`/api/progreso/reporte${query({ grado: grado.trim(), seccion: seccion.trim() })}`), [grado, seccion])

  return (
    <>
      <div className="filtros">
        <Campo etiqueta="Grado" ayuda="Ejemplo: 3°"><input value={grado} onChange={e => setGrado(e.target.value)} /></Campo>
        <Campo etiqueta="Sección"><input value={seccion} onChange={e => setSeccion(e.target.value)} /></Campo>
      </div>
      {cargando && !datos && <Cargando />}
      {error && <ErrorMsg texto={error} reintentar={recargar} />}
      {datos?.length === 0 && <Vacio>No hay estudiantes con ese filtro.</Vacio>}
      {datos && datos.length > 0 && <div className="tabla-scroll"><table className="apilada">
        <caption style={{ textAlign: 'left' }}>Progreso de los estudiantes activos</caption>
        <thead><tr><th>Estudiante</th><th>Grado</th><th>Lecturas</th><th>Partidas</th><th>Puntos</th><th>Última actividad</th></tr></thead>
        <tbody>{datos.map(r => (
          <tr key={r.usuarioId}><td data-label="Estudiante">{r.nombreCompleto}</td><td data-label="Grado">{r.grado ?? '—'} {r.seccion ?? ''}</td>
            <td data-label="Lecturas">{r.lecturasCompletadas}</td><td data-label="Partidas">{r.partidasJugadas}</td><td data-label="Puntos">{r.puntajeTotal}</td><td data-label="Última actividad">{fecha(r.ultimaActividadUtc)}</td></tr>
        ))}</tbody>
      </table></div>}
    </>
  )
}
