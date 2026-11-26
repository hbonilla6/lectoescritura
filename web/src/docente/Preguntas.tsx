import { useState, type FormEvent } from 'react'
import { api } from '../api'
import { Campo, Cargando, ErrorMsg } from '../components/ui'
import { mensaje, useCarga } from '../hooks'
import type { Pregunta, TipoContenido } from '../types'

/** Preguntas de comprensión de un cuento o poema, con la clave de respuestas visible para el docente. */
export default function Preguntas({ tipo, contenidoId }: { tipo: TipoContenido; contenidoId: number }) {
  const { datos, error, cargando, recargar } = useCarga(
    () => api.get<Pregunta[]>(`/api/preguntas?tipo=${tipo}&contenidoId=${contenidoId}`), [tipo, contenidoId])
  const [enunciado, setEnunciado] = useState('')
  const [opciones, setOpciones] = useState(['', '', ''])
  const [correcta, setCorrecta] = useState(0)
  const [err, setErr] = useState<string | null>(null)

  async function agregar(e: FormEvent) {
    e.preventDefault()
    setErr(null)
    const llenas = opciones.map((t, i) => ({ texto: t.trim(), esCorrecta: i === correcta })).filter(o => o.texto)
    if (llenas.length < 2) { setErr('Escribe al menos dos opciones.'); return }
    if (!llenas.some(o => o.esCorrecta)) { setErr('La opción marcada como correcta está vacía.'); return }
    try {
      await api.post('/api/preguntas', { tipo, contenidoId, enunciado: enunciado.trim(), opciones: llenas })
      setEnunciado(''); setOpciones(['', '', '']); setCorrecta(0)
      recargar()
    } catch (x) { setErr(mensaje(x)) }
  }
  async function quitar(id: number) {
    if (!window.confirm('¿Eliminar esta pregunta?')) return
    try { await api.del(`/api/preguntas/${id}`); recargar() } catch (x) { setErr(mensaje(x)) }
  }

  return (
    <div className="caja" style={{ marginTop: '.5rem' }}>
      <h3>Preguntas de comprensión</h3>
      {cargando && <Cargando />}
      {error && <ErrorMsg texto={error} reintentar={recargar} />}
      {datos?.length === 0 && <p>Aún no hay preguntas.</p>}
      <ol>
        {datos?.map(p => (
          <li key={p.id}>
            {p.enunciado} <button className="btn chico peligro" onClick={() => quitar(p.id)}>Quitar</button>
            <ul>{p.opciones.map(o => <li key={o.id}>{o.esCorrecta ? '✅ ' : ''}{o.texto}</li>)}</ul>
          </li>
        ))}
      </ol>
      <form className="formulario" onSubmit={agregar}>
        <Campo etiqueta="Nueva pregunta"><input value={enunciado} onChange={e => setEnunciado(e.target.value)} required minLength={3} /></Campo>
        <fieldset><legend>Opciones (marca la correcta)</legend>
          {opciones.map((o, i) => (
            <div className="fila" key={i} style={{ margin: '.4rem' }}>
              <input type="radio" name={`ok-${tipo}-${contenidoId}`} checked={correcta === i} onChange={() => setCorrecta(i)} aria-label={`Opción ${i + 1} es la correcta`} style={{ width: 24, minHeight: 24 }} />
              <input value={o} onChange={e => setOpciones(os => os.map((x, k) => (k === i ? e.target.value : x)))} aria-label={`Opción ${i + 1}`} style={{ flex: 1 }} />
            </div>
          ))}
        </fieldset>
        {err && <p role="alert" className="caja error">{err}</p>}
        <button className="btn principal">Agregar pregunta</button>
      </form>
    </div>
  )
}
