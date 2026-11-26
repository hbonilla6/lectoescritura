import { usePrefs } from '../preferencias'

export default function BarraLectura() {
  const { escala, subir, bajar, modoLectura, alternarModo } = usePrefs()
  return (
    <div className="barra-lectura" role="group" aria-label="Ajustes de lectura">
      <button className="btn" onClick={bajar} disabled={escala <= 1} aria-label="A− letra más pequeña">A−</button>
      <button className="btn" onClick={subir} disabled={escala >= 1.8} aria-label="A+ letra más grande">A+</button>
      <button className="btn" onClick={alternarModo} aria-pressed={modoLectura}>
        {modoLectura ? '☀ Modo normal' : '📖 Modo lectura'}
      </button>
    </div>
  )
}
