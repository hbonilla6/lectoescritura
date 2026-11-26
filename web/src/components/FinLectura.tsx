import { Link } from 'react-router-dom'
import { api, query } from '../api'
import { useAuth } from '../auth'
import { cicloDeGrado, useCarga } from '../hooks'
import { useProgreso } from '../progreso'
import { elegirSiguiente, estrellasDe } from '../recompensas'
import type { CuentoResumen, Pagina, Poema } from '../types'
import { Confeti, Estrellas, Lalo } from './Divertidos'

interface Props {
  tipo: 'Cuento' | 'Poema'
  id: number
  titulo: string
  aciertos: number
  total: number
  /** Si no se pudo guardar el progreso, se avisa sin estropear la celebración. */
  errorGuardado?: boolean
  onRepetir: () => void
}

/** Lo que ve el niño al terminar: celebración, estrellas y qué hacer ahora (nunca un callejón sin salida). */
export default function FinLectura({ tipo, id, titulo, aciertos, total, errorGuardado, onRepetir }: Props) {
  const { usuario } = useAuth()
  const { leido } = useProgreso()
  const ruta = tipo === 'Cuento' ? 'cuentos' : 'poemas'
  const palabra = tipo === 'Cuento' ? 'cuento' : 'poema'
  const ciclo = cicloDeGrado(usuario?.grado)
  const { datos } = useCarga(() => api.get<Pagina<CuentoResumen | Poema>>(`/api/${ruta}${query({ ciclo, tamano: 50 })}`), [ruta, ciclo])
  const siguiente = datos ? elegirSiguiente(datos.items, n => leido(tipo, n), id) : null

  const estrellas = estrellasDe(aciertos, total)
  const frase = total === 0 ? '¡Gran trabajo leyendo!'
    : estrellas === 3 ? '¡Lo entendiste todo! 🎉'
    : estrellas === 2 ? '¡Muy bien! Entendiste casi todo.'
    : '¡Buen intento! Si lo lees otra vez, lo entenderás mejor.'

  return (
    <section className="resultado" aria-labelledby="t-fin">
      <Confeti />
      <Estrellas n={estrellas} grande />
      <h2 id="t-fin">¡Terminaste «{titulo}»!</h2>
      <p role="status"><strong>{frase}</strong>{total > 0 && <><br />Respondiste bien {aciertos} de {total} {total === 1 ? 'pregunta' : 'preguntas'}.</>}</p>
      {errorGuardado && <p role="alert" className="caja error">No se pudo guardar tu progreso. Revisa tu internet.</p>}
      <div className="acciones">
        {siguiente
          ? <Link className="btn principal grande" to={`/${ruta}/${siguiente.id}`}>Leer el siguiente: {siguiente.titulo} →</Link>
          : datos && <p className="retro">🏅 ¡Ya leíste todos los {ruta} de tu ciclo!</p>}
        <Link className="btn grande" to="/juegos">🎮 Jugar</Link>
        <button className="btn" onClick={onRepetir}>↺ Leer otra vez</button>
        <Link className="btn" to={`/${ruta}`}>Ver todos los {ruta}</Link>
      </div>
      <Lalo><p>Tip de Lalo: ganaste una ⭐ por terminar este {palabra}.</p></Lalo>
    </section>
  )
}
