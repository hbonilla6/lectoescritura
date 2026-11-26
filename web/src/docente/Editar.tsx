import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import { Cargando, ErrorMsg } from '../components/ui'
import { useCarga } from '../hooks'
import type { CuentoDetalle, Poema, Refran, TipoContenido } from '../types'
import Formulario, { RUTA, VALORES_VACIOS, type Valores } from './Formulario'

type Detalle = CuentoDetalle | Poema | Refran

function aValores(tipo: TipoContenido, d: Detalle): Valores {
  const comun = { ciclo: d.ciclo, tema: d.tema, valor: d.valor, generadoConIA: d.generadoConIA }
  if (tipo === 'Cuento') {
    const c = d as CuentoDetalle
    return { ...VALORES_VACIOS, ...comun, titulo: c.titulo, portada: c.portadaUrl ?? '',
      paginas: c.paginas.map(p => ({ texto: p.texto, ilustracionUrl: p.ilustracionUrl ?? '' })) }
  }
  if (tipo === 'Poema') { const p = d as Poema; return { ...VALORES_VACIOS, ...comun, titulo: p.titulo, autor: p.autor, texto: p.texto } }
  const r = d as Refran
  return { ...VALORES_VACIOS, ...comun, texto: r.texto, significado: r.significado, ejemplo: r.ejemplo }
}

/** Corregir un cuento, poema o refrán ya creado, sin tener que borrarlo y empezar de nuevo. */
export default function Editar() {
  const { tipo: t, id: i } = useParams()
  const tipo = (['Cuento', 'Poema', 'Refran'] as const).find(x => x === t)
  const id = Number(i)
  const { datos, error, cargando, recargar } = useCarga(
    () => (tipo ? api.get<Detalle>(`/api/${RUTA[tipo]}/${id}`) : Promise.reject(new Error('Tipo no válido'))), [tipo, id])

  if (!tipo || !Number.isInteger(id)) return <ErrorMsg texto="Esa dirección no es válida." />
  if (cargando) return <Cargando />
  if (error || !datos) return <ErrorMsg texto={error ?? 'No se encontró el contenido.'} reintentar={recargar} />

  return (
    <>
      <p><Link to="/docente/contenido">← Volver a la lista</Link></p>
      <h2>Editar</h2>
      <Formulario tipo={tipo} id={id} inicial={aValores(tipo, datos)} estadoActual={datos.estado} observacion={datos.observacionRevision} />
    </>
  )
}
