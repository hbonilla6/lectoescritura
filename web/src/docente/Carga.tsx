import { useState } from 'react'
import { api } from '../api'
import { Campo } from '../components/ui'
import { mensaje } from '../hooks'
import type { ResultadoCarga } from '../types'
import { aTabla, convertir, decodificar, parseCsv, plantilla, type TipoCarga } from './csv'

const MAX_BYTES = 2 * 1024 * 1024
const NOMBRES: Record<TipoCarga, string> = { refranes: 'refranes', poemas: 'poemas', cuentos: 'cuentos' }

export default function Carga() {
  const [tipo, setTipo] = useState<TipoCarga>('refranes')
  const [res, setRes] = useState<ResultadoCarga | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function subir(archivo: File | undefined) {
    setRes(null); setError(null)
    if (!archivo) return
    if (archivo.size > MAX_BYTES) { setError('El archivo es muy grande (máximo 2 MB).'); return }

    let items: unknown[]
    const texto = decodificar(await archivo.arrayBuffer())
    if (/\.json$/i.test(archivo.name)) {
      let json: unknown
      try { json = JSON.parse(texto) } catch { setError('El archivo no es un JSON válido.'); return }
      if (!Array.isArray(json)) { setError('El archivo JSON debe contener una lista [ … ] de elementos.'); return }
      items = json
    } else {
      const r = convertir(tipo, aTabla(parseCsv(texto)))
      if ('error' in r) { setError(r.error); return }
      items = r.items
    }

    setEnviando(true)
    try { setRes(await api.post<ResultadoCarga>(`/api/carga-masiva/${tipo}`, items)) }
    catch (e) { setError(mensaje(e)) }
    finally { setEnviando(false) }
  }

  function descargarPlantilla() {
    const url = URL.createObjectURL(new Blob([plantilla(tipo)], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url; a.download = `plantilla-${tipo}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="caja formulario">
      <p>Carga varios {NOMBRES[tipo]} a la vez desde una hoja de <strong>Excel</strong>. Todo entra como <strong>borrador</strong> y se revisa antes de publicarse.</p>
      <ol style={{ margin: 0 }}>
        <li>Descarga la plantilla y ábrela en Excel.</li>
        <li>Llena una fila por cada elemento (hasta 200).</li>
        <li>Guarda con <em>Archivo → Guardar como → CSV UTF-8</em> y súbela aquí.</li>
      </ol>
      <Campo etiqueta="¿Qué vas a cargar?">
        <select value={tipo} onChange={e => { setTipo(e.target.value as TipoCarga); setRes(null); setError(null) }}>
          <option value="refranes">Refranes</option><option value="poemas">Poemas</option><option value="cuentos">Cuentos (una columna por página)</option>
        </select>
      </Campo>
      <div className="fila"><button type="button" className="btn" onClick={descargarPlantilla}>⬇ Descargar plantilla de {NOMBRES[tipo]}</button></div>
      <Campo etiqueta="Archivo (.csv o .json)"><input type="file" accept=".csv,.json,text/csv,application/json" disabled={enviando} onChange={e => { subir(e.target.files?.[0]); e.target.value = '' }} /></Campo>

      {enviando && <p role="status">Importando…</p>}
      {error && <p role="alert" className="caja error">{error}</p>}
      {res && (
        <div role="status" className={`caja ${res.errores.length ? 'error' : 'ok'}`}>
          <p><strong>{res.importados}</strong> de {res.recibidos} importados como borrador.</p>
          {res.errores.length > 0 && <>
            <p>Estas filas no se importaron (el número es la fila de datos, sin contar los encabezados). Corrígelas y vuelve a subir solo esas:</p>
            <ul>{res.errores.map(e => <li key={e.fila}>Fila {e.fila}: {e.errores.join(' · ')}</li>)}</ul>
          </>}
        </div>
      )}
    </div>
  )
}
