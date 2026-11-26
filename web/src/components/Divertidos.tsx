import { useMemo, type ReactNode } from 'react'

/** Lalo, el búho que acompaña al niño con mensajes cortos. */
export function Lalo({ children, tamano = 'normal' }: { children: ReactNode; tamano?: 'normal' | 'grande' }) {
  return (
    <div className={`lalo ${tamano === 'grande' ? 'lalo-grande' : ''}`}>
      <span className="lalo-cara" aria-hidden="true">🦉</span>
      <div className="lalo-globo">{children}</div>
    </div>
  )
}

export function Estrellas({ n, de = 3, grande = false }: { n: number; de?: number; grande?: boolean }) {
  return (
    <span className={`estrellas ${grande ? 'estrellas-grandes' : ''}`} role="img" aria-label={`${n} de ${de} estrellas`}>
      {Array.from({ length: de }, (_, i) => <span key={i} className={i < n ? 'on' : 'off'} aria-hidden="true">{i < n ? '⭐' : '☆'}</span>)}
    </span>
  )
}

/** Lluvia de confeti en CSS. Se oculta si la persona pidió menos animación. */
export function Confeti() {
  const piezas = useMemo(() => Array.from({ length: 28 }, (_, i) => ({
    izq: (i * 37) % 100, retraso: (i % 7) * 0.18, dur: 2.4 + (i % 5) * 0.35, color: ['#f97316', '#ec4899', '#22c55e', '#3b82f6', '#eab308', '#8b5cf6'][i % 6],
  })), [])
  return (
    <div className="confeti" aria-hidden="true">
      {piezas.map((p, i) => <i key={i} style={{ left: `${p.izq}%`, animationDelay: `${p.retraso}s`, animationDuration: `${p.dur}s`, background: p.color }} />)}
    </div>
  )
}

/** Barra de avance: `hechos` de `total`, con un texto encima. */
export function Barra({ texto, hechos, total }: { texto: string; hechos: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.round((hechos / total) * 100)) : 0
  return (
    <div className="ronda" role="progressbar" aria-label={texto} aria-valuemin={0} aria-valuemax={total} aria-valuenow={hechos}>
      <span>{texto}</span>
      <div className="ronda-barra"><div style={{ width: `${pct}%` }} /></div>
    </div>
  )
}

/** "Ronda 2 de 5": la barra muestra las rondas ya terminadas. */
export function BarraRonda({ actual, total, etiqueta = 'Ronda' }: { actual: number; total: number; etiqueta?: string }) {
  return <Barra texto={`${etiqueta} ${actual} de ${total}`} hechos={actual - 1} total={total} />
}

/** Franja de color con el título de la sección. */
export function Banner({ icono, titulo, children }: { icono: string; titulo: string; children?: ReactNode }) {
  return (
    <header className="banner">
      <span className="banner-icono" aria-hidden="true">{icono}</span>
      <div><h1>{titulo}</h1>{children}</div>
    </header>
  )
}
