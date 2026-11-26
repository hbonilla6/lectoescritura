import { useState, type FormEvent } from 'react'
import { api, query } from '../api'
import { Campo, Cargando, ErrorMsg, Paginador } from '../components/ui'
import { mensaje, useCarga } from '../hooks'
import type { Bitacora as Reg, Pagina } from '../types'

const TAMANO = 10

export default function Bitacora() {
  const [pagina, setPagina] = useState(1)
  const { datos, error, cargando, recargar } = useCarga(() => api.get<Pagina<Reg>>(`/api/bitacora-ia${query({ pagina, tamano: TAMANO })}`), [pagina])
  const [f, setF] = useState({ herramienta: '', prompt: '', proposito: '', resultado: '', revisadoPorHumano: false })
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null)

  async function registrar(e: FormEvent) {
    e.preventDefault(); setAviso(null)
    try {
      await api.post('/api/bitacora-ia', { ...f, resultado: f.resultado.trim() || null, tipo: null, contenidoId: null })
      setAviso({ ok: true, texto: 'Registrado en la bitácora.' })
      setF({ herramienta: '', prompt: '', proposito: '', resultado: '', revisadoPorHumano: false })
      setPagina(1); recargar()
    } catch (x) { setAviso({ ok: false, texto: mensaje(x) }) }
  }

  return (
    <>
      <form className="formulario caja" onSubmit={registrar}>
        <h2>Registrar uso de IA</h2>
        <p>Anota cada herramienta y prompt usados para crear contenido, según los lineamientos éticos del proyecto.</p>
        <div className="fila">
          <Campo etiqueta="Herramienta"><input value={f.herramienta} onChange={e => setF({ ...f, herramienta: e.target.value })} required minLength={2} maxLength={100} /></Campo>
          <Campo etiqueta="Propósito"><input value={f.proposito} onChange={e => setF({ ...f, proposito: e.target.value })} required minLength={3} maxLength={300} placeholder="Borrador de cuento de 1.er ciclo" /></Campo>
        </div>
        <Campo etiqueta="Prompt usado"><textarea value={f.prompt} onChange={e => setF({ ...f, prompt: e.target.value })} required minLength={3} maxLength={8000} /></Campo>
        <Campo etiqueta="Notas sobre el resultado (opcional)"><textarea value={f.resultado} onChange={e => setF({ ...f, resultado: e.target.value })} maxLength={2000} /></Campo>
        <label className="fila"><input type="checkbox" style={{ width: 24, minHeight: 24 }} checked={f.revisadoPorHumano} onChange={e => setF({ ...f, revisadoPorHumano: e.target.checked })} />
          <span>Una persona revisó y corrigió el resultado</span></label>
        {aviso && <p role={aviso.ok ? 'status' : 'alert'} className={`caja ${aviso.ok ? 'ok' : 'error'}`}>{aviso.texto}</p>}
        <button className="btn principal">Registrar</button>
      </form>

      <h2>Registros</h2>
      {cargando && !datos && <Cargando />}
      {error && <ErrorMsg texto={error} reintentar={recargar} />}
      {datos?.items.length === 0 && <p className="vacio">Aún no hay registros.</p>}
      {datos && datos.items.length > 0 && <div className="tabla-scroll"><table className="apilada">
        <thead><tr><th>Fecha</th><th>Quién</th><th>Herramienta</th><th>Propósito</th><th>Prompt</th><th>Revisado</th></tr></thead>
        <tbody>{datos.items.map(r => (
          <tr key={r.id}><td data-label="Fecha">{new Date(r.fechaUtc).toLocaleDateString('es-SV')}</td><td data-label="Quién">{r.usuario}</td><td data-label="Herramienta">{r.herramienta}</td><td data-label="Propósito">{r.proposito}</td>
            <td data-label="Prompt" style={{ maxWidth: 320, whiteSpace: 'pre-wrap' }}>{r.prompt}</td><td data-label="Revisado">{r.revisadoPorHumano ? 'Sí' : 'No'}</td></tr>
        ))}</tbody>
      </table></div>}
      {datos && <Paginador pagina={pagina} tamano={TAMANO} total={datos.total} onCambiar={setPagina} />}
    </>
  )
}
