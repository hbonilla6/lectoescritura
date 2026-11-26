import { Link, Navigate } from 'react-router-dom'
import { api, query } from '../api'
import { useAuth } from '../auth'
import { Lalo } from '../components/Divertidos'
import { Cargando } from '../components/ui'
import { cicloDeGrado, useCarga } from '../hooks'
import { useProgreso } from '../progreso'
import { elegirSiguiente, insignias } from '../recompensas'
import type { CuentoResumen, Pagina, Poema, Refran } from '../types'

interface Listas { cuentos: CuentoResumen[]; poemas: Poema[]; refranes: Refran[] }

export default function Inicio() {
  const { usuario, esPersonal } = useAuth()
  const { leido, resumen, estrellas } = useProgreso()
  const ciclo = cicloDeGrado(usuario?.grado)
  const { datos, cargando } = useCarga<Listas>(async () => {
    const [c, p, r] = await Promise.all([
      api.get<Pagina<CuentoResumen>>(`/api/cuentos${query({ ciclo, tamano: 50 })}`),
      api.get<Pagina<Poema>>(`/api/poemas${query({ ciclo, tamano: 50 })}`),
      api.get<Pagina<Refran>>(`/api/refranes${query({ ciclo, tamano: 50 })}`),
    ])
    return { cuentos: c.items, poemas: p.items, refranes: r.items }
  }, [ciclo])

  if (esPersonal) return <Navigate to="/docente" replace />
  const nombre = usuario?.nombreCompleto.split(' ')[0]
  const partidas = resumen?.juegos.reduce((s, j) => s + j.partidas, 0) ?? 0
  const logradas = insignias(resumen).filter(i => i.lograda).length

  const sigCuento = datos ? elegirSiguiente(datos.cuentos, id => leido('Cuento', id)) : null
  const sigPoema = datos ? elegirSiguiente(datos.poemas, id => leido('Poema', id)) : null
  const continuar = sigCuento
    ? { a: `/cuentos/${sigCuento.id}`, icono: '📖', texto: 'Lee este cuento', titulo: sigCuento.titulo, sec: 'sec-cuentos' }
    : sigPoema ? { a: `/poemas/${sigPoema.id}`, icono: '🎶', texto: 'Lee este poema', titulo: sigPoema.titulo, sec: 'sec-poemas' } : null

  const nuevo = (resumen?.lecturasCompletadas ?? 0) === 0 && partidas === 0
  const mensajeLalo = nuevo ? '¡Empecemos! Lee tu primer cuento y gana tu primera ⭐.'
    : continuar ? 'Hoy te sugiero esto. ¡Te va a gustar!'
    : '¡Ya leíste todo lo de tu ciclo! Juega para practicar lo que aprendiste.'

  const prog = (items: { id: number }[], tipo: 'Cuento' | 'Poema' | 'Refran') => {
    const leidos = items.filter(i => leido(tipo, i.id)).length
    return { leidos, total: items.length, pct: items.length ? Math.round((leidos / items.length) * 100) : 0 }
  }
  const pc = prog(datos?.cuentos ?? [], 'Cuento'), pp = prog(datos?.poemas ?? [], 'Poema'), pr = prog(datos?.refranes ?? [], 'Refran')

  return (
    <>
      <h1>¡Hola, {nombre}! 👋</h1>
      <Lalo><p>{mensajeLalo}</p></Lalo>
      {cargando && !datos && <Cargando />}
      {continuar && (
        <Link to={continuar.a} className={`continuar ${continuar.sec}`}>
          <span className="tile-icono" aria-hidden="true">{continuar.icono}</span>
          <span><small>{continuar.texto}</small><strong>{continuar.titulo}</strong></span>
        </Link>
      )}
      <ul className="mosaico">
        <Tile a="/cuentos" sec="sec-cuentos" icono="📖" titulo="Cuentos" pie={`${pc.leidos} de ${pc.total} leídos`} pct={pc.pct} />
        <Tile a="/poemas" sec="sec-poemas" icono="🎶" titulo="Poemas" pie={`${pp.leidos} de ${pp.total} leídos`} pct={pp.pct} />
        <Tile a="/refranes" sec="sec-refranes" icono="💡" titulo="Refranes" pie={`${pr.leidos} de ${pr.total} entendidos`} pct={pr.pct} />
        <Tile a="/juegos" sec="sec-juegos" icono="🎮" titulo="Juegos" pie={partidas === 0 ? '5 juegos para probar' : `${partidas} ${partidas === 1 ? 'partida jugada' : 'partidas jugadas'}`} />
        <Tile a="/progreso" sec="sec-progreso" icono="⭐" titulo="Mi progreso" pie={`${estrellas} ${estrellas === 1 ? 'estrella' : 'estrellas'} · ${logradas} de 8 insignias`} />
      </ul>
    </>
  )
}

function Tile({ a, sec, icono, titulo, pie, pct }: { a: string; sec: string; icono: string; titulo: string; pie: string; pct?: number }) {
  return (
    <li>
      <Link to={a} className={`tile ${sec}`}>
        <span className="tile-icono" aria-hidden="true">{icono}</span>
        <span className="tile-titulo">{titulo}</span>
        <small>{pie}</small>
        {pct !== undefined && <div className="mini-barra" aria-hidden="true"><div style={{ width: `${pct}%` }} /></div>}
      </Link>
    </li>
  )
}
