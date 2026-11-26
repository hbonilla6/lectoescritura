import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { Banner, Confeti, Estrellas, Lalo } from '../components/Divertidos'
import { Cargando, ErrorMsg } from '../components/ui'
import { cicloDeGrado, mensaje } from '../hooks'
import { useProgreso } from '../progreso'
import { estrellasDeJuego, juegoSugerido } from '../recompensas'
import type { Ciclo, TipoJuego } from '../types'
import { infoJuego, NIVELES } from './catalogo'
import { puntaje } from './logic'

interface Props<T> {
  juego: TipoJuego
  /** Trae el material del juego. Debe lanzar si no hay suficiente. */
  cargar: (ciclo: Ciclo, nivel: number) => Promise<T>
  /** Dibuja la partida; llama a `fin` una vez al terminar. */
  jugar: (datos: T, nivel: number, fin: (aciertos: number, errores: number) => void) => ReactNode
}

type Fase =
  | { f: 'config' }
  | { f: 'cargando' }
  | { f: 'error'; texto: string }
  | { f: 'jugando'; datos: unknown; clave: number }
  | { f: 'fin'; aciertos: number; errores: number; pts: number; mejorAntes: number; guardado: 'si' | 'no' | 'pendiente' }

/** Marco común de los juegos: elegir nivel (un toque), jugar, ver estrellas y decidir qué sigue. */
export default function Partida<T>({ juego, cargar, jugar }: Props<T>) {
  const { usuario } = useAuth()
  const { resumen, recargar } = useProgreso()
  const info = infoJuego(juego)
  const ciclo = cicloDeGrado(usuario?.grado)
  const [nivel, setNivel] = useState(1)
  const [fase, setFase] = useState<Fase>({ f: 'config' })

  async function empezar(n: number) {
    setNivel(n)
    setFase({ f: 'cargando' })
    try {
      const datos = await cargar(ciclo, n)
      setFase({ f: 'jugando', datos, clave: Date.now() })
    } catch (e) {
      setFase({ f: 'error', texto: mensaje(e) })
    }
  }

  async function terminar(aciertos: number, errores: number) {
    const pts = puntaje(aciertos, errores)
    const mejorAntes = resumen?.juegos.find(j => j.juego === juego)?.mejorPuntaje ?? 0
    setFase({ f: 'fin', aciertos, errores, pts, mejorAntes, guardado: 'pendiente' })
    try {
      await api.post('/api/progreso/puntajes', { juego, nivel, puntaje: pts })
      setFase(f => (f.f === 'fin' ? { ...f, guardado: 'si' } : f))
      recargar()
    } catch {
      setFase(f => (f.f === 'fin' ? { ...f, guardado: 'no' } : f))
    }
  }

  const otro = infoJuego(juegoSugerido(resumen, juego))

  return (
    <div className="sec-juegos">
      <p><Link to="/juegos">← Todos los juegos</Link></p>
      <Banner icono={info.icono} titulo={info.nombre} />

      {fase.f === 'config' && (
        <>
          <Lalo><p>{info.descripcion}. ¿Qué nivel quieres?</p></Lalo>
          <div className="niveles" role="group" aria-label="Elige un nivel">
            {NIVELES.map(n => (
              <button key={n.n} className="nivel-btn" onClick={() => empezar(n.n)}>
                <span>{n.nombre}<small>{n.detalle}</small></span>
                <span aria-hidden="true">{n.estrellas}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {fase.f === 'cargando' && <Cargando texto="Preparando el juego…" />}
      {fase.f === 'error' && <ErrorMsg texto={fase.texto} reintentar={() => setFase({ f: 'config' })} />}
      {fase.f === 'jugando' && <div key={fase.clave}>{jugar(fase.datos as T, nivel, terminar)}</div>}
      {fase.f === 'fin' && (() => {
        const estrellas = estrellasDeJuego(fase.aciertos, fase.errores)
        const record = fase.pts > fase.mejorAntes
        const puedeSubir = estrellas === 3 && nivel < 3
        return (
          <section className="resultado" aria-labelledby="t-fin">
            <Confeti />
            <Estrellas n={estrellas} grande />
            <h2 id="t-fin">{estrellas === 3 ? '¡Increíble!' : estrellas === 2 ? '¡Muy bien!' : '¡Buen intento!'}</h2>
            <p role="status">
              <strong>{fase.pts} puntos</strong> · {fase.aciertos} {fase.aciertos === 1 ? 'acierto' : 'aciertos'}, {fase.errores} {fase.errores === 1 ? 'error' : 'errores'}
              {record && <><br />🏅 <strong>¡Nuevo récord!</strong></>}
            </p>
            {fase.guardado === 'no' && <p role="alert" className="caja error">No se pudo guardar tu puntaje. Revisa tu internet.</p>}
            <div className="acciones">
              {puedeSubir
                ? <button className="btn principal grande" onClick={() => empezar(nivel + 1)}>¡Sube al nivel {nivel + 1}! {NIVELES[nivel].estrellas}</button>
                : <button className="btn principal grande" onClick={() => empezar(nivel)}>↺ Jugar otra vez</button>}
              <Link className="btn grande" to={`/juegos/${otro.ruta}`}>{otro.icono} Probar: {otro.nombre}</Link>
              <button className="btn" onClick={() => setFase({ f: 'config' })}>Cambiar de nivel</button>
              <Link className="btn" to="/">Ir al inicio</Link>
            </div>
          </section>
        )
      })()}
    </div>
  )
}
