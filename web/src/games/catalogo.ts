import type { TipoJuego } from '../types'

export interface InfoJuego { tipo: TipoJuego; ruta: string; icono: string; nombre: string; descripcion: string }

export const CATALOGO: InfoJuego[] = [
  { tipo: 'Silabas', ruta: 'silabas', icono: '🔤', nombre: 'Formar palabras', descripcion: 'Ordena las sílabas para armar la palabra' },
  { tipo: 'Memoria', ruta: 'memoria', icono: '🃏', nombre: 'Memoria', descripcion: 'Encuentra las parejas de cartas' },
  { tipo: 'SopaDeLetras', ruta: 'sopa', icono: '🔎', nombre: 'Sopa de letras', descripcion: 'Busca las palabras escondidas' },
  { tipo: 'CompletarRefranes', ruta: 'refranes', icono: '💡', nombre: 'Completar refranes', descripcion: 'Descubre qué palabra falta' },
  { tipo: 'EscrituraGuiada', ruta: 'escritura', icono: '✏️', nombre: 'Escribe la palabra', descripcion: 'Escucha y escribe la palabra' },
]

export const infoJuego = (t: TipoJuego) => CATALOGO.find(j => j.tipo === t)!

export const NIVELES = [
  { n: 1, estrellas: '⭐', nombre: 'Fácil', detalle: 'Con pistas' },
  { n: 2, estrellas: '⭐⭐', nombre: 'Medio', detalle: 'Palabras más largas' },
  { n: 3, estrellas: '⭐⭐⭐', nombre: 'Difícil', detalle: 'Un reto para valientes' },
] as const
