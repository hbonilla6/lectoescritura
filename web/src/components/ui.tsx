import type { ReactNode } from 'react'
import { NOMBRE_ESTADO, type Estado } from '../types'

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return <p role="status" className="estado-carga">{texto}</p>
}

export function ErrorMsg({ texto, reintentar }: { texto: string; reintentar?: () => void }) {
  return (
    <div role="alert" className="caja error">
      <p>{texto}</p>
      {reintentar && <button className="btn" onClick={reintentar}>Intentar de nuevo</button>}
    </div>
  )
}

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="vacio">{children}</p>
}

export function EtiquetaEstado({ estado }: { estado: Estado }) {
  return <span className={`etiqueta est-${estado}`}>{NOMBRE_ESTADO[estado]}</span>
}

export function Paginador({ pagina, tamano, total, onCambiar }: { pagina: number; tamano: number; total: number; onCambiar: (p: number) => void }) {
  const paginas = Math.max(1, Math.ceil(total / tamano))
  if (paginas <= 1) return null
  return (
    <nav className="paginador" aria-label="Páginas de resultados">
      <button className="btn" disabled={pagina <= 1} onClick={() => onCambiar(pagina - 1)}>← Anterior</button>
      <span>Página {pagina} de {paginas}</span>
      <button className="btn" disabled={pagina >= paginas} onClick={() => onCambiar(pagina + 1)}>Siguiente →</button>
    </nav>
  )
}

export function Campo({ etiqueta, children, ayuda }: { etiqueta: string; children: ReactNode; ayuda?: string }) {
  return (
    <label className="campo">
      <span>{etiqueta}</span>
      {children}
      {ayuda && <small>{ayuda}</small>}
    </label>
  )
}
