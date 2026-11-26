import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth'
import Layout from './components/Layout'
import Login from './pages/Login'
import Inicio from './pages/Inicio'
import Biblioteca from './pages/Biblioteca'
import VisorCuento from './pages/VisorCuento'
import VisorPoema from './pages/VisorPoema'
import Refranes from './pages/Refranes'
import Juegos from './pages/Juegos'
import Progreso from './pages/Progreso'
import Panel from './docente/Panel'
import type { ReactNode } from 'react'

function Protegida({ children, soloPersonal, soloEstudiante }: { children: ReactNode; soloPersonal?: boolean; soloEstudiante?: boolean }) {
  const { usuario, esPersonal } = useAuth()
  const loc = useLocation()
  if (!usuario) return <Navigate to="/login" state={{ desde: loc.pathname }} replace />
  if (soloPersonal && !esPersonal) return <Navigate to="/" replace />
  if (soloEstudiante && esPersonal) return <Navigate to="/docente" replace />
  return <>{children}</>
}

export default function App() {
  const E = (c: ReactNode) => <Protegida soloEstudiante>{c}</Protegida>
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Protegida><Inicio /></Protegida>} />
        <Route path="/cuentos" element={E(<Biblioteca tipo="Cuento" />)} />
        <Route path="/cuentos/:id" element={E(<VisorCuento />)} />
        <Route path="/poemas" element={E(<Biblioteca tipo="Poema" />)} />
        <Route path="/poemas/:id" element={E(<VisorPoema />)} />
        <Route path="/refranes" element={E(<Refranes />)} />
        <Route path="/juegos/*" element={E(<Juegos />)} />
        <Route path="/progreso" element={E(<Progreso />)} />
        <Route path="/docente/*" element={<Protegida soloPersonal><Panel /></Protegida>} />
        <Route path="*" element={<p className="vacio">Esta página no existe. <a href="/">Volver al inicio</a></p>} />
      </Route>
    </Routes>
  )
}
