import { useState } from 'react'
import { Campo } from '../components/ui'
import type { TipoContenido } from '../types'
import Formulario from './Formulario'

export default function Nuevo() {
  const [tipo, setTipo] = useState<TipoContenido>('Cuento')
  return (
    <>
      <div className="caja" style={{ marginBottom: '1rem' }}>
        <Campo etiqueta="¿Qué vas a agregar?">
          <select value={tipo} onChange={e => setTipo(e.target.value as TipoContenido)}>
            <option value="Cuento">Cuento</option><option value="Poema">Poema</option><option value="Refran">Refrán</option>
          </select>
        </Campo>
      </div>
      {/* key: al cambiar de tipo se reinicia el formulario */}
      <Formulario key={tipo} tipo={tipo} />
    </>
  )
}
