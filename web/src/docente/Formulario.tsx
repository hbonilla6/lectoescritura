import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { Campo } from '../components/ui'
import { mensaje } from '../hooks'
import { NOMBRE_CICLO, type Ciclo, type Estado, type TipoContenido } from '../types'
import Preguntas from './Preguntas'

export interface Valores {
  titulo: string; autor: string; texto: string; significado: string; ejemplo: string; portada: string
  paginas: { texto: string; ilustracionUrl: string }[]
  ciclo: Ciclo; tema: string; valor: string; generadoConIA: boolean
}
export const VALORES_VACIOS: Valores = {
  titulo: '', autor: '', texto: '', significado: '', ejemplo: '', portada: '', paginas: [{ texto: '', ilustracionUrl: '' }],
  ciclo: 'Primero', tema: '', valor: '', generadoConIA: false,
}
export const RUTA: Record<TipoContenido, string> = { Cuento: 'cuentos', Poema: 'poemas', Refran: 'refranes' }
const NOMBRE: Record<TipoContenido, string> = { Cuento: 'cuento', Poema: 'poema', Refran: 'refrán' }

interface Props {
  tipo: TipoContenido
  /** Presente al editar: se guarda con PUT sobre este contenido. */
  id?: number
  inicial?: Valores
  estadoActual?: Estado
  observacion?: string | null
}

type Guardado = { id: number; enviado: boolean; mostrarPreguntas: boolean }

/** Formulario de cuento, poema o refrán, para crear y para editar. Al guardar ofrece los siguientes pasos. */
export default function Formulario({ tipo, id, inicial, estadoActual, observacion }: Props) {
  const [v, setV] = useState<Valores>(inicial ?? VALORES_VACIOS)
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [guardado, setGuardado] = useState<Guardado | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const set = <K extends keyof Valores>(k: K, val: Valores[K]) => setV(x => ({ ...x, [k]: val }))
  const urlONull = (s: string) => s.trim() || null
  const editando = id !== undefined

  async function guardar(e: FormEvent) {
    e.preventDefault()
    setError(null); setEnviando(true)
    const comun = { ciclo: v.ciclo, tema: v.tema, valor: v.valor, generadoConIA: v.generadoConIA }
    const cuerpo = tipo === 'Cuento'
      ? { ...comun, titulo: v.titulo, portadaUrl: urlONull(v.portada), paginas: v.paginas.map((p, i) => ({ orden: i + 1, texto: p.texto, ilustracionUrl: urlONull(p.ilustracionUrl) })) }
      : tipo === 'Poema' ? { ...comun, titulo: v.titulo, autor: v.autor, texto: v.texto }
      : { ...comun, texto: v.texto, significado: v.significado, ejemplo: v.ejemplo }
    try {
      const r = editando
        ? await api.put<{ id: number }>(`/api/${RUTA[tipo]}/${id}`, cuerpo)
        : await api.post<{ id: number }>(`/api/${RUTA[tipo]}`, cuerpo)
      setGuardado({ id: r.id ?? id!, enviado: false, mostrarPreguntas: false })
    } catch (x) { setError(mensaje(x)) }
    finally { setEnviando(false) }
  }

  async function enviarARevision() {
    if (!guardado) return
    setAviso(null)
    try {
      await api.put(`/api/${RUTA[tipo]}/${guardado.id}/estado`, { estado: 'EnRevision', observacion: null })
      setGuardado({ ...guardado, enviado: true })
    } catch (x) { setAviso(mensaje(x)) }
  }

  function otro() {
    setV({ ...VALORES_VACIOS, ciclo: v.ciclo }); setGuardado(null); setAviso(null); window.scrollTo({ top: 0 })
  }

  if (guardado) {
    return (
      <div className="caja formulario" role="status">
        <h2 style={{ margin: 0 }}>✅ {editando ? 'Cambios guardados' : `${NOMBRE[tipo][0].toUpperCase() + NOMBRE[tipo].slice(1)} guardado`}</h2>
        <p style={{ margin: 0 }}>
          {guardado.enviado
            ? 'Ya está en revisión: otro docente podrá aprobarlo para que los estudiantes lo vean.'
            : 'Quedó como borrador. Los estudiantes aún no lo ven: debe pasar por revisión.'}
        </p>
        {aviso && <p role="alert" className="caja error">{aviso}</p>}
        <div className="fila">
          {!guardado.enviado && <button className="btn principal" onClick={enviarARevision}>📨 Enviar a revisión ahora</button>}
          {tipo !== 'Refran' && !guardado.mostrarPreguntas && (
            <button className="btn" onClick={() => setGuardado({ ...guardado, mostrarPreguntas: true })}>❓ Agregar preguntas de comprensión</button>
          )}
          {!editando && <button className="btn" onClick={otro}>➕ Crear otro {NOMBRE[tipo]}</button>}
          <Link className="btn" to="/docente/contenido">Ir a la lista</Link>
        </div>
        {guardado.mostrarPreguntas && tipo !== 'Refran' && <Preguntas tipo={tipo} contenidoId={guardado.id} />}
      </div>
    )
  }

  return (
    <form className="formulario caja" onSubmit={guardar}>
      {editando && estadoActual === 'Aprobado' && (
        <p className="caja error" role="note">Este contenido está <strong>aprobado</strong>. Si guardas cambios volverá a borrador y otro docente deberá aprobarlo de nuevo.</p>
      )}
      {editando && estadoActual === 'Rechazado' && observacion && (
        <p className="caja error" role="note"><strong>Motivo del rechazo:</strong> {observacion}</p>
      )}

      {tipo !== 'Refran' && <Campo etiqueta="Título"><input value={v.titulo} onChange={e => set('titulo', e.target.value)} required minLength={2} maxLength={200} /></Campo>}
      {tipo === 'Poema' && <Campo etiqueta="Autor"><input value={v.autor} onChange={e => set('autor', e.target.value)} required maxLength={150} /></Campo>}
      {tipo === 'Poema' && <Campo etiqueta="Versos" ayuda="Un verso por línea."><textarea value={v.texto} onChange={e => set('texto', e.target.value)} required maxLength={4000} /></Campo>}
      {tipo === 'Refran' && <>
        <Campo etiqueta="Refrán"><input value={v.texto} onChange={e => set('texto', e.target.value)} required minLength={3} maxLength={300} /></Campo>
        <Campo etiqueta="Significado explicado para niños"><textarea value={v.significado} onChange={e => set('significado', e.target.value)} required maxLength={1000} /></Campo>
        <Campo etiqueta="Ejemplo de uso"><textarea value={v.ejemplo} onChange={e => set('ejemplo', e.target.value)} required maxLength={1000} /></Campo>
      </>}

      {tipo === 'Cuento' && <>
        <Campo etiqueta="Imagen de portada (dirección web, opcional)"><input type="url" value={v.portada} onChange={e => set('portada', e.target.value)} /></Campo>
        <fieldset><legend>Páginas del cuento</legend>
          {v.paginas.map((p, i) => (
            <div key={i} className="formulario" style={{ margin: '.75rem' }}>
              <Campo etiqueta={`Página ${i + 1}`}>
                <textarea value={p.texto} required maxLength={4000} onChange={e => set('paginas', v.paginas.map((x, k) => (k === i ? { ...x, texto: e.target.value } : x)))} />
              </Campo>
              <Campo etiqueta="Ilustración (dirección web, opcional)">
                <input type="url" value={p.ilustracionUrl} onChange={e => set('paginas', v.paginas.map((x, k) => (k === i ? { ...x, ilustracionUrl: e.target.value } : x)))} />
              </Campo>
              {v.paginas.length > 1 && <button type="button" className="btn chico peligro" onClick={() => set('paginas', v.paginas.filter((_, k) => k !== i))}>Quitar página {i + 1}</button>}
            </div>
          ))}
          <button type="button" className="btn" style={{ margin: '.75rem' }} onClick={() => set('paginas', [...v.paginas, { texto: '', ilustracionUrl: '' }])}>+ Agregar página</button>
        </fieldset>
      </>}

      <div className="fila">
        <Campo etiqueta="Ciclo">
          <select value={v.ciclo} onChange={e => set('ciclo', e.target.value as Ciclo)}>
            {(Object.keys(NOMBRE_CICLO) as Ciclo[]).map(c => <option key={c} value={c}>{NOMBRE_CICLO[c]}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Tema"><input value={v.tema} onChange={e => set('tema', e.target.value)} required maxLength={80} /></Campo>
        <Campo etiqueta="Valor"><input value={v.valor} onChange={e => set('valor', e.target.value)} required maxLength={80} placeholder="Respeto, honestidad…" /></Campo>
      </div>
      <label className="fila">
        <input type="checkbox" style={{ width: 24, minHeight: 24 }} checked={v.generadoConIA} onChange={e => set('generadoConIA', e.target.checked)} />
        <span>Se creó con apoyo de IA (recuerda registrar el prompt en la bitácora)</span>
      </label>

      {error && <p role="alert" className="caja error">{error}</p>}
      <button className="btn principal" disabled={enviando}>{enviando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Guardar borrador'}</button>
    </form>
  )
}
