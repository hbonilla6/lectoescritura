import { Banner, Lalo } from '../components/Divertidos'
import { Cargando } from '../components/ui'
import { infoJuego } from '../games/catalogo'
import { useProgreso } from '../progreso'
import { insignias } from '../recompensas'

export default function Progreso() {
  const { resumen, estrellas } = useProgreso()
  if (!resumen) return <Cargando />
  const lista = [...insignias(resumen)].sort((a, b) => Number(b.lograda) - Number(a.lograda)) // las logradas primero
  const logradas = lista.filter(i => i.lograda).length
  const proxima = [...lista].filter(i => !i.lograda).sort((a, b) => b.actual / b.meta - a.actual / a.meta)[0] // la más cercana

  return (
    <div className="sec-progreso">
      <Banner icono="⭐" titulo="Mi progreso" />
      <Lalo tamano="grande">
        <p><strong>Tienes {estrellas} {estrellas === 1 ? 'estrella' : 'estrellas'} ⭐</strong></p>
        <p>Ganas una por cada texto que lees y por cada juego que terminas.
          {proxima ? ` Tu próxima meta: «${proxima.nombre}». ${proxima.descripcion}.` : ' ¡Lograste todas las insignias!'}</p>
      </Lalo>

      <h2>Mis insignias ({logradas} de {lista.length})</h2>
      <ul className="insignias">
        {lista.map(i => (
          <li key={i.id} className={`insignia ${i.lograda ? 'lograda' : ''}`}>
            <span className="ico" aria-hidden="true">{i.icono}</span>
            <strong>{i.nombre}</strong>
            <small>{i.lograda ? '¡Lograda!' : `${i.descripcion} (${i.actual} de ${i.meta})`}</small>
          </li>
        ))}
      </ul>

      <h2>Mis lecturas</h2>
      <p className="caja">📖 {resumen.cuentosLeidos} cuentos · 🎶 {resumen.poemasLeidos} poemas · 💡 {resumen.refranesLeidos} refranes</p>

      <h2>Mis juegos</h2>
      {resumen.juegos.length === 0
        ? <Lalo><p>Aún no has jugado. ¡Anímate, es divertido! 🎮</p></Lalo>
        : <div className="tabla-scroll"><table className="apilada">
            <thead><tr><th>Juego</th><th>Partidas</th><th>Mejor puntaje</th><th>Promedio</th></tr></thead>
            <tbody>{resumen.juegos.map(j => (
              <tr key={j.juego}><td data-label="Juego">{infoJuego(j.juego).icono} {infoJuego(j.juego).nombre}</td><td data-label="Partidas">{j.partidas}</td>
                <td data-label="Mejor puntaje">{j.mejorPuntaje}</td><td data-label="Promedio">{Math.round(j.promedio)}</td></tr>
            ))}</tbody>
          </table></div>}
    </div>
  )
}
