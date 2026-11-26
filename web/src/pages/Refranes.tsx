import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, query } from '../api'
import { useAuth } from '../auth'
import BarraLectura from '../components/BarraLectura'
import { Banner, BarraRonda, Confeti, Estrellas, Lalo } from '../components/Divertidos'
import VozAlta from '../components/VozAlta'
import { Cargando, ErrorMsg } from '../components/ui'
import { cicloDeGrado, useCarga } from '../hooks'
import { useProgreso } from '../progreso'
import type { Pagina, Refran } from '../types'

/** Los refranes se ven de uno en uno, como tarjetas; los que aún no entendió van primero. */
export default function Refranes() {
  const { usuario } = useAuth()
  const ciclo = cicloDeGrado(usuario?.grado)
  const { datos, error, cargando, recargar } = useCarga(() => api.get<Pagina<Refran>>(`/api/refranes${query({ ciclo, tamano: 50 })}`), [ciclo])
  if (cargando) return <Cargando />
  if (error || !datos) return <ErrorMsg texto={error ?? 'No se pudieron cargar los refranes.'} reintentar={recargar} />
  return <Mazo refranes={datos.items} />
}

function Mazo({ refranes }: { refranes: Refran[] }) {
  const { leido, marcarLeido } = useProgreso()
  // El orden se fija al abrir: no cambia mientras el niño avanza.
  const orden = useMemo(() => [...refranes].sort((a, b) => Number(leido('Refran', a.id)) - Number(leido('Refran', b.id))), []) // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0)
  const [fin, setFin] = useState(false)
  const [aviso, setAviso] = useState(false)

  if (orden.length === 0)
    return <div className="sec-refranes"><Banner icono="💡" titulo="Refranes" /><Lalo><p>Todavía no hay refranes para ti. ¡Pronto habrá!</p></Lalo></div>

  if (fin)
    return (
      <div className="sec-refranes">
        <Banner icono="💡" titulo="Refranes" />
        <section className="resultado" aria-labelledby="t-fin">
          <Confeti /><Estrellas n={3} grande />
          <h2 id="t-fin">¡Repasaste todos los refranes!</h2>
          <p>Ahora puedes ponerlos a prueba jugando.</p>
          <div className="acciones">
            <Link className="btn principal grande" to="/juegos/refranes">💡 Jugar a completar refranes</Link>
            <button className="btn" onClick={() => { setFin(false); setI(0) }}>↺ Verlos otra vez</button>
            <Link className="btn" to="/">Ir al inicio</Link>
          </div>
        </section>
      </div>
    )

  const r = orden[i]
  const yaLeido = leido('Refran', r.id)

  async function entendi() {
    setAviso(false)
    marcarLeido('Refran', r.id).catch(() => setAviso(true))
    if (i + 1 >= orden.length) setFin(true)
    else setI(i + 1)
  }

  return (
    <div className="sec-refranes">
      <Banner icono="💡" titulo="Refranes"><p>Lee cada refrán y descubre qué significa.</p></Banner>
      <BarraRonda actual={i + 1} total={orden.length} etiqueta="Refrán" />
      <BarraLectura />
      <article className="refran-grande" key={r.id}>
        {yaLeido && <span className="chip">✓ Ya lo entendiste</span>}
        <blockquote>“{r.texto}”</blockquote>
        <div className="dato"><strong>Significa:</strong> {r.significado}</div>
        <div className="dato"><strong>Por ejemplo:</strong> {r.ejemplo}</div>
        <VozAlta texto={`${r.texto}. Significa: ${r.significado}. Por ejemplo: ${r.ejemplo}`} />
      </article>
      {aviso && <p role="alert" className="caja error">No se pudo guardar tu progreso. Revisa tu internet.</p>}
      <div className="pasador">
        <button className="btn grande" disabled={i === 0} onClick={() => setI(i - 1)}>← Atrás</button>
        <button className="btn principal grande" onClick={entendi}>¡Lo entendí! ✓</button>
      </div>
      <p style={{ textAlign: 'center' }}>
        <button className="btn chico" onClick={() => (i + 1 >= orden.length ? setFin(true) : setI(i + 1))}>Saltar este refrán →</button>
      </p>
    </div>
  )
}
