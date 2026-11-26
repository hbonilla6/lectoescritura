import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { Lalo } from '../components/Divertidos'
import { Campo, ErrorMsg } from '../components/ui'
import { mensaje } from '../hooks'

export default function Login() {
  const { usuario, entrar } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [ver, setVer] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  if (usuario) return <Navigate to="/" replace />

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError(null); setEnviando(true)
    try {
      await entrar(user, pass)
      nav((loc.state as { desde?: string } | null)?.desde ?? '/', { replace: true })
    } catch (err) {
      setError(mensaje(err)); setEnviando(false)
    }
  }

  return (
    <div style={{ maxWidth: 460, margin: '1.5rem auto' }}>
      <Lalo tamano="grande"><p>¡Hola! Soy Lalo. Escribe tu usuario y tu contraseña para entrar.</p></Lalo>
      <form className="caja formulario" onSubmit={enviar}>
        <h1 style={{ margin: 0 }}>Entrar</h1>
        <Campo etiqueta="Usuario">
          <input value={user} onChange={e => setUser(e.target.value)} autoComplete="username" autoCapitalize="none" required />
        </Campo>
        <Campo etiqueta="Contraseña">
          <input type={ver ? 'text' : 'password'} value={pass} onChange={e => setPass(e.target.value)} autoComplete="current-password" required />
        </Campo>
        <label className="fila"><input type="checkbox" style={{ width: 26, minHeight: 26 }} checked={ver} onChange={e => setVer(e.target.checked)} /> <span>Mostrar mi contraseña</span></label>
        {error && <ErrorMsg texto={error} />}
        <button className="btn principal grande" disabled={enviando}>{enviando ? 'Entrando…' : '¡Entrar!'}</button>
        <small>¿Olvidaste tu contraseña? Pídele a tu docente que te dé una nueva.</small>
      </form>
    </div>
  )
}
