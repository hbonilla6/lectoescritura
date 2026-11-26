import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, query } from '../api'
import { useAuth } from '../auth'
import { Campo, Cargando, ErrorMsg, EtiquetaEstado, Paginador, Vacio } from '../components/ui'
import { mensaje, useCarga } from '../hooks'
import type { CuentoResumen, Estado, Pagina, Poema, Refran, TipoContenido } from '../types'
import Preguntas from './Preguntas'

type Fila = { id: number; titulo: string; ciclo: string; tema: string; estado: Estado; extra?: string }

const RUTA: Record<TipoContenido, string> = { Cuento: 'cuentos', Poema: 'poemas', Refran: 'refranes' }
const TAMANO = 15

function aFila(tipo: TipoContenido, x: CuentoResumen | Poema | Refran): Fila {
  if (tipo === 'Refran') { const r = x as Refran; return { id: r.id, titulo: r.texto, ciclo: r.ciclo, tema: r.tema, estado: r.estado } }
  const c = x as CuentoResumen | Poema
  return { id: c.id, titulo: c.titulo, ciclo: c.ciclo, tema: c.tema, estado: c.estado }
}

export default function Contenido() {
  const { tieneRol } = useAuth()
  const nav = useNavigate()
  const [tipo, setTipo] = useState<TipoContenido>('Cuento')
  const [estado, setEstado] = useState<Estado | ''>('')
  const [q, setQ] = useState('')
  const [pagina, setPagina] = useState(1)
  const [abierta, setAbierta] = useState<number | null>(null)
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null)

  const { datos, error, cargando, recargar } = useCarga(
    () => api.get<Pagina<CuentoResumen | Poema | Refran>>(`/api/${RUTA[tipo]}${query({ estado, q: q.trim(), pagina, tamano: TAMANO })}`),
    [tipo, estado, q, pagina])

  async function accion(f: () => Promise<unknown>, ok: string) {
    setAviso(null)
    try { await f(); setAviso({ ok: true, texto: ok }); recargar() }
    catch (e) { setAviso({ ok: false, texto: mensaje(e) }) }
  }
  const cambiarEstado = (id: number, nuevo: Estado, obs?: string) =>
    accion(() => api.put(`/api/${RUTA[tipo]}/${id}/estado`, { estado: nuevo, observacion: obs ?? null }), 'Estado actualizado.')

  function rechazar(id: number) {
    const motivo = window.prompt('¿Por qué se rechaza? (el autor lo verá)')
    if (motivo?.trim()) cambiarEstado(id, 'Rechazado', motivo.trim())
  }
  function eliminar(id: number, titulo: string) {
    if (window.confirm(`¿Eliminar “${titulo}”? Esto no se puede deshacer.`))
      accion(() => api.del(`/api/${RUTA[tipo]}/${id}`), 'Eliminado.')
  }

  return (
    <>
      <div className="filtros">
        <Campo etiqueta="Tipo">
          <select value={tipo} onChange={e => { setTipo(e.target.value as TipoContenido); setPagina(1); setAbierta(null) }}>
            <option value="Cuento">Cuentos</option><option value="Poema">Poemas</option><option value="Refran">Refranes</option>
          </select>
        </Campo>
        <Campo etiqueta="Estado">
          <select value={estado} onChange={e => { setEstado(e.target.value as Estado | ''); setPagina(1) }}>
            <option value="">Todos</option><option value="Borrador">Borrador</option><option value="EnRevision">En revisión</option>
            <option value="Aprobado">Aprobado</option><option value="Rechazado">Rechazado</option>
          </select>
        </Campo>
        <Campo etiqueta="Buscar"><input type="search" value={q} onChange={e => { setQ(e.target.value); setPagina(1) }} /></Campo>
      </div>

      {aviso && <p role={aviso.ok ? 'status' : 'alert'} className={`caja ${aviso.ok ? 'ok' : 'error'}`}>{aviso.texto}</p>}
      {error && <ErrorMsg texto={error} reintentar={recargar} />}
      {cargando && !datos && <Cargando />}
      {datos && datos.items.length === 0 && <Vacio>No hay contenido con estos filtros.</Vacio>}

      {datos && datos.items.length > 0 && (
        <div className="tabla-scroll">
          <table className="apilada">
            <thead><tr><th>Título</th><th>Ciclo</th><th>Tema</th><th>Estado</th><th>Acciones</th></tr></thead>
            <tbody>
              {datos.items.map(raw => {
                const f = aFila(tipo, raw)
                return (
                  <tr key={f.id}>
                    <td data-label="Título">{f.titulo}</td><td data-label="Ciclo">{f.ciclo}</td><td data-label="Tema">{f.tema}</td><td data-label="Estado"><EtiquetaEstado estado={f.estado} /></td>
                    <td data-label="Acciones">
                      <div className="fila">
                        {f.estado === 'Borrador' && <button className="btn chico" onClick={() => cambiarEstado(f.id, 'EnRevision')}>Enviar a revisión</button>}
                        {f.estado === 'Rechazado' && <button className="btn chico" onClick={() => cambiarEstado(f.id, 'Borrador')}>Volver a borrador</button>}
                        {f.estado === 'EnRevision' && <>
                          <button className="btn chico principal" onClick={() => cambiarEstado(f.id, 'Aprobado')}>Aprobar</button>
                          <button className="btn chico" onClick={() => rechazar(f.id)}>Rechazar</button>
                        </>}
                        {f.estado === 'Aprobado' && <button className="btn chico" onClick={() => cambiarEstado(f.id, 'Borrador')}>Despublicar</button>}
                        <button className="btn chico" onClick={() => nav(`/docente/editar/${tipo}/${f.id}`)}>Editar</button>
                        {tipo !== 'Refran' && <button className="btn chico" aria-expanded={abierta === f.id} onClick={() => setAbierta(abierta === f.id ? null : f.id)}>Preguntas</button>}
                        <button className="btn chico peligro" onClick={() => eliminar(f.id, f.titulo)}>Eliminar</button>
                      </div>
                      {tipo !== 'Refran' && abierta === f.id && <Preguntas tipo={tipo} contenidoId={f.id} />}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <p><small>Un contenido solo se publica cuando lo aprueba una persona distinta de quien lo creó{tieneRol('Administrador') ? ' (el administrador puede aprobar el suyo)' : ''}.</small></p>
      {datos && <Paginador pagina={pagina} tamano={TAMANO} total={datos.total} onCambiar={setPagina} />}
    </>
  )
}
