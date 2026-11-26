import { useState, type FormEvent } from 'react'
import { api, query } from '../api'
import { Campo, Cargando, ErrorMsg } from '../components/ui'
import { mensaje, useCarga } from '../hooks'
import { NOMBRE_CICLO, type Ciclo, type Palabra } from '../types'

export default function Palabras() {
  const [ciclo, setCiclo] = useState<Ciclo>('Primero')
  const { datos, error, cargando, recargar } = useCarga(() => api.get<Palabra[]>(`/api/palabras${query({ ciclo, cantidad: 100 })}`), [ciclo])
  const [texto, setTexto] = useState('')
  const [silabas, setSilabas] = useState('')
  const [dificultad, setDificultad] = useState(1)
  const [imagen, setImagen] = useState('')
  const [err, setErr] = useState<string | null>(null)

  async function agregar(e: FormEvent) {
    e.preventDefault(); setErr(null)
    try {
      await api.post('/api/palabras', { texto, silabas, ciclo, dificultad, imagenUrl: imagen.trim() || null })
      setTexto(''); setSilabas(''); setImagen(''); recargar()
    } catch (x) { setErr(mensaje(x)) }
  }
  async function quitar(id: number) {
    try { await api.del(`/api/palabras/${id}`); recargar() } catch (x) { setErr(mensaje(x)) }
  }

  return (
    <>
      <form className="formulario caja" onSubmit={agregar}>
        <div className="fila">
          <Campo etiqueta="Ciclo"><select value={ciclo} onChange={e => setCiclo(e.target.value as Ciclo)}>
            {(Object.keys(NOMBRE_CICLO) as Ciclo[]).map(c => <option key={c} value={c}>{NOMBRE_CICLO[c]}</option>)}</select></Campo>
          <Campo etiqueta="Palabra"><input value={texto} onChange={e => setTexto(e.target.value)} required maxLength={60} /></Campo>
          <Campo etiqueta="Sílabas" ayuda="Separadas por guion: ca-sa"><input value={silabas} onChange={e => setSilabas(e.target.value)} required /></Campo>
          <Campo etiqueta="Dificultad"><select value={dificultad} onChange={e => setDificultad(Number(e.target.value))}>
            <option value={1}>1 · Fácil</option><option value={2}>2 · Media</option><option value={3}>3 · Difícil</option></select></Campo>
        </div>
        <Campo etiqueta="Imagen (dirección web, opcional)"><input type="url" value={imagen} onChange={e => setImagen(e.target.value)} /></Campo>
        {err && <p role="alert" className="caja error">{err}</p>}
        <button className="btn principal">Agregar palabra</button>
      </form>
      <h2>Palabras del {NOMBRE_CICLO[ciclo].toLowerCase()}</h2>
      {cargando && <Cargando />}
      {error && <ErrorMsg texto={error} reintentar={recargar} />}
      <div className="tabla-scroll"><table className="apilada">
        <thead><tr><th>Palabra</th><th>Sílabas</th><th>Nivel</th><th>Acciones</th></tr></thead>
        <tbody>{datos?.sort((a, b) => a.texto.localeCompare(b.texto, 'es')).map(p => (
          <tr key={p.id}><td data-label="Palabra">{p.texto}</td><td data-label="Sílabas">{p.silabas}</td><td data-label="Nivel">{p.dificultad}</td>
            <td data-label="Acciones"><button className="btn chico peligro" onClick={() => quitar(p.id)}>Quitar</button></td></tr>
        ))}</tbody>
      </table></div>
    </>
  )
}
