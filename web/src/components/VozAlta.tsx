import { useEffect, useState } from 'react'

const soportado = typeof window !== 'undefined' && 'speechSynthesis' in window

/** Lectura en voz alta con la Web Speech API del navegador. No se muestra si el navegador no la tiene. */
export default function VozAlta({ texto, etiqueta = 'Leer en voz alta' }: { texto: string; etiqueta?: string }) {
  const [hablando, setHablando] = useState(false)

  // Detener al cambiar de texto o al salir de la pantalla.
  useEffect(() => () => { if (soportado) window.speechSynthesis.cancel() }, [texto])

  if (!soportado) return null

  function alternar() {
    const s = window.speechSynthesis
    if (hablando) { s.cancel(); setHablando(false); return }
    const u = new SpeechSynthesisUtterance(texto)
    const voces = s.getVoices()
    const voz = voces.find(v => /^es[-_](SV|419|MX|US)/i.test(v.lang)) ?? voces.find(v => v.lang.toLowerCase().startsWith('es'))
    u.lang = voz?.lang ?? 'es-419'
    if (voz) u.voice = voz
    u.rate = 0.85 // un poco más lento para quienes están aprendiendo a leer
    u.onend = () => setHablando(false)
    u.onerror = () => setHablando(false)
    s.cancel()
    s.speak(u)
    setHablando(true)
  }

  return (
    <button className="btn" onClick={alternar} aria-pressed={hablando}>
      {hablando ? '⏹ Detener' : `🔊 ${etiqueta}`}
    </button>
  )
}
