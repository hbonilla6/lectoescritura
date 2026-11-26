import { useState, type FormEvent } from 'react'
import { api, query } from '../api'
import { useAuth } from '../auth'
import { Campo, Cargando, ErrorMsg, Paginador } from '../components/ui'
import { mensaje, useCarga } from '../hooks'
import type { Pagina, Rol, UsuarioLista } from '../types'

const TAMANO = 20

export default function Estudiantes() {
  const { tieneRol } = useAuth()
  const admin = tieneRol('Administrador')
  const [pagina, setPagina] = useState(1)
  const [q, setQ] = useState('')
  const { datos, error, cargando, recargar } = useCarga(
    () => api.get<Pagina<UsuarioLista>>(`/api/usuarios${query({ q: q.trim(), pagina, tamano: TAMANO })}`), [q, pagina])

  const [f, setF] = useState({ usuario: '', password: '', nombreCompleto: '', rol: 'Estudiante' as Rol, grado: '', seccion: '' })
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null)

  async function crear(e: FormEvent) {
    e.preventDefault(); setAviso(null)
    try {
      await api.post('/api/usuarios', { ...f, grado: f.rol === 'Estudiante' ? f.grado : null, seccion: f.seccion.trim() || null })
      setAviso({ ok: true, texto: `Usuario “${f.usuario}” creado.` })
      setF({ ...f, usuario: '', password: '', nombreCompleto: '' })
      recargar()
    } catch (x) { setAviso({ ok: false, texto: mensaje(x) }) }
  }
  async function nuevaClave(u: UsuarioLista) {
    const sugerida = ['luna', 'sol', 'mar', 'flor', 'gato', 'nube', 'rio'][Math.floor(Math.random() * 7)] + String(Math.floor(1000 + Math.random() * 9000))
    const clave = window.prompt(`Nueva contraseña para ${u.nombreCompleto} (mínimo 8 caracteres, con al menos un número).\nPuedes usar la sugerida o escribir otra:`, sugerida)
    if (!clave) return
    try {
      await api.post(`/api/usuarios/${u.id}/restablecer-password`, { passwordNueva: clave })
      setAviso({ ok: true, texto: `Nueva contraseña de ${u.nombreCompleto}: ${clave} — anótala y entrégasela. La cuenta quedó desbloqueada.` })
    } catch (x) { setAviso({ ok: false, texto: mensaje(x) }) }
  }
  async function alternar(u: UsuarioLista) {
    try { await api.post(`/api/usuarios/${u.id}/${u.activo ? 'desactivar' : 'activar'}`); recargar() }
    catch (x) { setAviso({ ok: false, texto: mensaje(x) }) }
  }

  return (
    <>
      <form className="formulario caja" onSubmit={crear}>
        <h2>Crear usuario</h2>
        <div className="fila">
          <Campo etiqueta="Nombre completo"><input value={f.nombreCompleto} onChange={e => setF({ ...f, nombreCompleto: e.target.value })} required minLength={2} /></Campo>
          <Campo etiqueta="Usuario" ayuda="Letras sin tilde, números, punto o guion"><input value={f.usuario} onChange={e => setF({ ...f, usuario: e.target.value })} required minLength={3} pattern="[A-Za-z0-9._\-]+" autoCapitalize="none" /></Campo>
          <Campo etiqueta="Contraseña inicial" ayuda="Mínimo 8 caracteres"><input type="text" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} required minLength={8} autoComplete="off" /></Campo>
        </div>
        <div className="fila">
          {admin && <Campo etiqueta="Rol"><select value={f.rol} onChange={e => setF({ ...f, rol: e.target.value as Rol })}>
            <option>Estudiante</option><option>Docente</option><option>Administrador</option></select></Campo>}
          {f.rol === 'Estudiante' && <>
            <Campo etiqueta="Grado" ayuda="Ejemplo: 3°"><input value={f.grado} onChange={e => setF({ ...f, grado: e.target.value })} required maxLength={20} /></Campo>
            <Campo etiqueta="Sección"><input value={f.seccion} onChange={e => setF({ ...f, seccion: e.target.value })} maxLength={20} /></Campo>
          </>}
        </div>
        {aviso && <p role={aviso.ok ? 'status' : 'alert'} className={`caja ${aviso.ok ? 'ok' : 'error'}`}>{aviso.texto}</p>}
        <button className="btn principal">Crear usuario</button>
      </form>

      <h2>Usuarios</h2>
      <Campo etiqueta="Buscar"><input type="search" value={q} onChange={e => { setQ(e.target.value); setPagina(1) }} /></Campo>
      {cargando && !datos && <Cargando />}
      {error && <ErrorMsg texto={error} reintentar={recargar} />}
      {datos && <div className="tabla-scroll"><table className="apilada">
        <thead><tr><th>Nombre</th><th>Usuario</th><th>Rol</th><th>Grado</th><th>Estado</th><th>Acciones</th></tr></thead>
        <tbody>{datos.items.map(u => (
          <tr key={u.id}><td data-label="Nombre">{u.nombreCompleto}</td><td data-label="Usuario">{u.usuario}</td><td data-label="Rol">{u.roles.join(', ')}</td><td data-label="Grado">{u.grado ?? '—'} {u.seccion ?? ''}</td>
            <td data-label="Estado">{u.activo ? 'Activo' : 'Inactivo'}</td>
            <td data-label="Acciones"><div className="fila"><button className="btn chico" onClick={() => nuevaClave(u)}>🔑 Nueva contraseña</button><button className="btn chico" onClick={() => alternar(u)}>{u.activo ? 'Desactivar' : 'Activar'}</button></div></td></tr>
        ))}</tbody>
      </table></div>}
      {datos && <Paginador pagina={pagina} tamano={TAMANO} total={datos.total} onCambiar={setPagina} />}
    </>
  )
}
