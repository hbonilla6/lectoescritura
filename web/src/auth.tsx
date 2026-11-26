import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { alSesionExpirada, api, guardarSesion, leerSesion } from './api'
import type { LoginRespuesta, Rol, UsuarioInfo } from './types'

interface AuthCtx {
  usuario: UsuarioInfo | null
  esPersonal: boolean
  entrar: (usuario: string, password: string) => Promise<UsuarioInfo>
  salir: () => void
  tieneRol: (r: Rol) => boolean
}

const Ctx = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioInfo | null>(() => leerSesion()?.usuario ?? null)

  const salir = useCallback(() => {
    guardarSesion(null)
    setUsuario(null)
  }, [])

  useEffect(() => alSesionExpirada(salir), [salir])

  const entrar = useCallback(async (u: string, p: string) => {
    const r = await api.post<LoginRespuesta>('/api/auth/login', { usuario: u.trim(), password: p })
    guardarSesion(r)
    setUsuario(r.usuario)
    return r.usuario
  }, [])

  const valor = useMemo<AuthCtx>(() => ({
    usuario,
    esPersonal: !!usuario?.roles.some(r => r === 'Administrador' || r === 'Docente'),
    entrar,
    salir,
    tieneRol: r => !!usuario?.roles.includes(r),
  }), [usuario, entrar, salir])

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return c
}
