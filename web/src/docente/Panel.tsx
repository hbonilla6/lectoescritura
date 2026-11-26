import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { api } from '../api'
import { useCarga } from '../hooks'
import type { Pagina } from '../types'
import Bitacora from './Bitacora'
import Carga from './Carga'
import Contenido from './Contenido'
import Editar from './Editar'
import Estudiantes from './Estudiantes'
import Nuevo from './Nuevo'
import Palabras from './Palabras'
import Reporte from './Reporte'

const TABS = [
  ['contenido', 'Contenido y revisión'],
  ['nuevo', 'Agregar contenido'],
  ['carga', 'Carga masiva'],
  ['palabras', 'Palabras de juegos'],
  ['estudiantes', 'Usuarios'],
  ['reporte', 'Progreso'],
  ['bitacora', 'Bitácora de IA'],
] as const

/** Cuántos contenidos esperan revisión (cuentos + poemas + refranes), para que ningún docente tenga que ir a buscarlos. */
function usePendientes() {
  const { pathname } = useLocation() // se vuelve a contar al cambiar de sección
  const { datos } = useCarga(async () => {
    const total = (ruta: string) => api.get<Pagina<unknown>>(`/api/${ruta}?estado=EnRevision&tamano=1`).then(r => r.total)
    const [a, b, c] = await Promise.all([total('cuentos'), total('poemas'), total('refranes')])
    return a + b + c
  }, [pathname])
  return datos ?? 0
}

export default function Panel() {
  const pendientes = usePendientes()
  return (
    <>
      <h1>Panel del docente</h1>
      <nav className="pestanas" aria-label="Secciones del panel">
        {TABS.map(([a, t]) => (
          <NavLink key={a} to={`/docente/${a}`}>
            {t}{a === 'contenido' && pendientes > 0 && <span className="contador">{pendientes}<span className="solo-lectores"> por revisar</span></span>}
          </NavLink>
        ))}
      </nav>
      <Routes>
        <Route index element={<Navigate to="/docente/contenido" replace />} />
        <Route path="contenido" element={<Contenido />} />
        <Route path="nuevo" element={<Nuevo />} />
        <Route path="editar/:tipo/:id" element={<Editar />} />
        <Route path="carga" element={<Carga />} />
        <Route path="palabras" element={<Palabras />} />
        <Route path="estudiantes" element={<Estudiantes />} />
        <Route path="reporte" element={<Reporte />} />
        <Route path="bitacora" element={<Bitacora />} />
      </Routes>
    </>
  )
}
