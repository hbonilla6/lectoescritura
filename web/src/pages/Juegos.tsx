import { Link, Route, Routes } from 'react-router-dom'
import { api, query } from '../api'
import { Banner, Lalo } from '../components/Divertidos'
import { CATALOGO } from '../games/catalogo'
import CompletarRefranes from '../games/CompletarRefranes'
import Escritura from '../games/Escritura'
import { barajar } from '../games/logic'
import Memoria from '../games/Memoria'
import Partida from '../games/Partida'
import { cargarPalabras } from '../games/palabras'
import Silabas from '../games/Silabas'
import Sopa from '../games/Sopa'
import { useProgreso } from '../progreso'
import type { Pagina, Refran } from '../types'

function Menu() {
  const { resumen } = useProgreso()
  return (
    <div className="sec-juegos">
      <Banner icono="🎮" titulo="Juegos"><p>Aprende jugando. ¡Elige uno!</p></Banner>
      <ul className="mosaico">
        {CATALOGO.map(j => {
          const s = resumen?.juegos.find(x => x.juego === j.tipo)
          return (
            <li key={j.tipo}>
              <Link to={`/juegos/${j.ruta}`} className="tile sec-juegos">
                <span className="tile-icono" aria-hidden="true">{j.icono}</span>
                <span className="tile-titulo">{j.nombre}</span>
                <small>{j.descripcion}</small>
                <small><strong>{s && s.partidas > 0 ? `🏅 Mejor: ${s.mejorPuntaje} puntos · ${s.partidas} ${s.partidas === 1 ? 'partida' : 'partidas'}` : '✨ ¡Nuevo para ti!'}</strong></small>
              </Link>
            </li>
          )
        })}
      </ul>
      <Lalo><p>Cada juego que terminas te da una ⭐.</p></Lalo>
    </div>
  )
}

export default function Juegos() {
  return (
    <Routes>
      <Route index element={<Menu />} />
      <Route path="silabas" element={<Partida juego="Silabas" cargar={(c, n) => cargarPalabras(c, n, 3, 5)}
        jugar={(p, _n, fin) => <Silabas palabras={p} fin={fin} />} />} />
      <Route path="memoria" element={<Partida juego="Memoria" cargar={(c, n) => cargarPalabras(c, n, 3, 3 + n)}
        jugar={(p, _n, fin) => <Memoria palabras={p} fin={fin} />} />} />
      <Route path="sopa" element={<Partida juego="SopaDeLetras" cargar={(c, n) => cargarPalabras(c, n, 3, 3 + n)}
        jugar={(p, n, fin) => <Sopa palabras={p} nivel={n} fin={fin} />} />} />
      <Route path="refranes" element={<Partida juego="CompletarRefranes"
        cargar={async c => {
          const r = await api.get<Pagina<Refran>>(`/api/refranes${query({ ciclo: c, tamano: 50 })}`)
          if (r.items.length < 3) throw new Error('Aún no hay suficientes refranes para este ciclo. Pídele a tu docente que agregue más.')
          return barajar(r.items).slice(0, 8)
        }}
        jugar={(r, _n, fin) => <CompletarRefranes refranes={r} fin={fin} />} />} />
      <Route path="escritura" element={<Partida juego="EscrituraGuiada" cargar={(c, n) => cargarPalabras(c, n, 3, 5)}
        jugar={(p, n, fin) => <Escritura palabras={p} nivel={n} fin={fin} />} />} />
    </Routes>
  )
}
