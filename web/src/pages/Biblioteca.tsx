import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api, query } from '../api'
import { useAuth } from '../auth'
import { Banner, Lalo } from '../components/Divertidos'
import { Campo, Cargando, ErrorMsg, Paginador } from '../components/ui'
import { cicloDeGrado, useCarga } from '../hooks'
import { useProgreso } from '../progreso'
import type { CuentoResumen, Pagina, Poema, TipoContenido } from '../types'

const TAMANO = 12

/** Lista de cuentos o poemas aprobados, con sello de "leído" o "¡nuevo!". */
export default function Biblioteca({ tipo }: { tipo: Extract<TipoContenido, 'Cuento' | 'Poema'> }) {
  const { usuario } = useAuth()
  const { leido } = useProgreso()
  const esCuento = tipo === 'Cuento'
  const ruta = esCuento ? 'cuentos' : 'poemas'
  const sec = esCuento ? 'sec-cuentos' : 'sec-poemas'
  const miCiclo = cicloDeGrado(usuario?.grado)
  const [soloMio, setSoloMio] = useState(true)
  const [q, setQ] = useState('')
  const [pagina, setPagina] = useState(1)

  const { datos, error, cargando, recargar } = useCarga(
    () => api.get<Pagina<CuentoResumen | Poema>>(`/api/${ruta}${query({ ciclo: soloMio ? miCiclo : '', q: q.trim(), pagina, tamano: TAMANO })}`),
    [ruta, soloMio, miCiclo, q, pagina])

  return (
    <div className={sec}>
      <Banner icono={esCuento ? '📖' : '🎶'} titulo={esCuento ? 'Cuentos' : 'Poemas'}>
        <p>{esCuento ? 'Elige un cuento y ¡a leer!' : 'Elige un poema para leer y escuchar.'}</p>
      </Banner>
      <div className="filtros">
        <Campo etiqueta="Buscar">
          <input type="search" value={q} onChange={e => { setQ(e.target.value); setPagina(1) }} placeholder="Escribe una palabra" />
        </Campo>
        <div role="group" aria-label="Qué mostrar" className="segmentos">
          <button aria-pressed={soloMio} onClick={() => { setSoloMio(true); setPagina(1) }}>Para mí</button>
          <button aria-pressed={!soloMio} onClick={() => { setSoloMio(false); setPagina(1) }}>Todos</button>
        </div>
      </div>

      {error && <ErrorMsg texto={error} reintentar={recargar} />}
      {cargando && !datos && <Cargando />}
      {datos && datos.items.length === 0 && (
        <Lalo><p>{q ? 'No encontré nada con esa palabra. ¡Prueba con otra!' : `Todavía no hay ${ruta} aquí. Pronto habrá más.`}</p></Lalo>
      )}
      {datos && (
        <ul className="mosaico" aria-busy={cargando}>
          {datos.items.map(i => (
            <li key={i.id}>
              <Link to={`/${ruta}/${i.id}`} className="libro">
                <span className={`sello ${leido(tipo, i.id) ? 'leido' : 'nuevo'}`}>{leido(tipo, i.id) ? '✓ Leído' : '¡Nuevo!'}</span>
                <div className="libro-portada">
                  {'portadaUrl' in i && i.portadaUrl ? <img src={i.portadaUrl} alt="" /> : <span aria-hidden="true">{esCuento ? '📖' : '🎶'}</span>}
                </div>
                <div className="libro-cuerpo">
                  <strong>{i.titulo}</strong>
                  <span className="chip">{i.tema}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {datos && <Paginador pagina={pagina} tamano={TAMANO} total={datos.total} onCambiar={setPagina} />}
    </div>
  )
}
