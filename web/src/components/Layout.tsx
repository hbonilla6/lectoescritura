import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { useProgreso } from '../progreso'

const ITEMS = [
  { a: '/', ico: '🏠', t: 'Inicio', sec: '', fin: true },
  { a: '/cuentos', ico: '📖', t: 'Cuentos', sec: 'sec-cuentos', fin: false },
  { a: '/poemas', ico: '🎶', t: 'Poemas', sec: 'sec-poemas', fin: false },
  { a: '/refranes', ico: '💡', t: 'Refranes', sec: 'sec-refranes', fin: false },
  { a: '/juegos', ico: '🎮', t: 'Juegos', sec: 'sec-juegos', fin: false },
  { a: '/progreso', ico: '⭐', t: 'Progreso', sec: 'sec-progreso', fin: false },
]

function NavEstudiante() {
  return (
    <nav className="nav-est" aria-label="Principal">
      {ITEMS.map(i => (
        <NavLink key={i.a} to={i.a} end={i.fin} className={i.sec}>
          <span className="ico" aria-hidden="true">{i.ico}</span>{i.t}
        </NavLink>
      ))}
    </nav>
  )
}

export default function Layout() {
  const { usuario, esPersonal, salir } = useAuth()
  const { estrellas } = useProgreso()
  const nav = useNavigate()
  const estudiante = !!usuario && !esPersonal

  return (
    <>
      <a className="salto" href="#contenido">Saltar al contenido</a>
      <header className="cabecera">
        <div className="contenedor">
          <Link to="/" className="logo"><span aria-hidden="true">🦉</span> Aprendo leyendo</Link>
          {estudiante && <NavEstudiante />}
          {usuario && (
            <div className="cabecera-der">
              {estudiante && <Link to="/progreso" className="chip-estrellas" aria-label={estrellas === 1 ? '1 estrella ganada' : `${estrellas} estrellas ganadas`}>⭐ {estrellas}</Link>}
              {esPersonal && <NavLink className="btn" to="/docente">Panel del docente</NavLink>}
              {esPersonal && <span><span aria-hidden="true">👤</span> {usuario.nombreCompleto.split(' ')[0]}</span>}
              <button className="btn" onClick={() => { salir(); nav('/login') }}>Salir</button>
            </div>
          )}
        </div>
      </header>
      <main id="contenido" className={`contenedor ${estudiante ? 'con-nav' : ''}`} tabIndex={-1}>
        <Outlet />
      </main>
    </>
  )
}
