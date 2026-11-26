/** Lectura de archivos CSV de Excel y conversión a lo que espera la carga masiva de la API. */

/** Decodifica bytes de un CSV: UTF-8 si es válido; si no, Windows-1252 (lo que guarda Excel en español por defecto). */
export function decodificar(bytes: ArrayBuffer): string {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes) }
  catch { return new TextDecoder('windows-1252').decode(bytes) }
}

/** Elige el separador más frecuente en la primera línea, ignorando lo que está entre comillas. */
export function detectarSeparador(texto: string): string {
  const linea = texto.replace(/^﻿/, '').split(/\r?\n/, 1)[0] ?? ''
  const cuenta: Record<string, number> = { ';': 0, ',': 0, '\t': 0 }
  let enComillas = false
  for (const c of linea) {
    if (c === '"') enComillas = !enComillas
    else if (!enComillas && c in cuenta) cuenta[c]++
  }
  return Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0][0]
}

/** Separa un CSV en filas y celdas. Soporta comillas, comillas dobles escapadas y saltos de línea dentro de celdas. */
export function parseCsv(textoOriginal: string): string[][] {
  const texto = textoOriginal.replace(/^﻿/, '')
  const sep = detectarSeparador(texto)
  const filas: string[][] = []
  let fila: string[] = [], celda = '', enComillas = false
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]
    if (enComillas) {
      if (c === '"') { if (texto[i + 1] === '"') { celda += '"'; i++ } else enComillas = false }
      else celda += c
    } else if (c === '"') enComillas = true
    else if (c === sep) { fila.push(celda); celda = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++
      fila.push(celda); celda = ''
      filas.push(fila); fila = []
    } else celda += c
  }
  if (celda !== '' || fila.length > 0) { fila.push(celda); filas.push(fila) }
  // Excel agrega filas vacías al final: se descartan las que no tienen nada.
  return filas.filter(f => f.some(c => c.trim() !== ''))
}

const clave = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '')

export interface Tabla { columnas: string[]; registros: Record<string, string>[] }

/** La primera fila son los encabezados (sin importar mayúsculas, tildes ni espacios). */
export function aTabla(filas: string[][]): Tabla {
  if (filas.length === 0) return { columnas: [], registros: [] }
  const columnas = filas[0].map(clave)
  const registros = filas.slice(1).map(f => Object.fromEntries(columnas.map((c, i) => [c, (f[i] ?? '').trim()])))
  return { columnas, registros }
}

export function normalizarCiclo(s: string): string {
  const k = clave(s)
  if (/^(1|primero|primer|primerciclo|1a3|1ro)/.test(k)) return 'Primero'
  if (/^(2|segundo|segun|segundociclo|4a6|2do)/.test(k)) return 'Segundo'
  return s // el servidor lo rechaza con un mensaje claro
}
const esSi = (s: string) => /^(si|true|1|x)$/.test(clave(s))

export type TipoCarga = 'refranes' | 'poemas' | 'cuentos'

const REQUERIDAS: Record<TipoCarga, string[]> = {
  refranes: ['texto', 'significado', 'ejemplo', 'ciclo', 'tema', 'valor'],
  poemas: ['titulo', 'autor', 'texto', 'ciclo', 'tema', 'valor'],
  cuentos: ['titulo', 'ciclo', 'tema', 'valor', 'pagina1'],
}

/** Devuelve el JSON para la API, o el motivo por el que el archivo no sirve. */
export function convertir(tipo: TipoCarga, t: Tabla): { items: unknown[] } | { error: string } {
  const faltan = REQUERIDAS[tipo].filter(c => !t.columnas.includes(c))
  if (faltan.length) return { error: `Al archivo le faltan estas columnas: ${faltan.join(', ')}. Descarga la plantilla para ver el formato.` }
  if (t.registros.length === 0) return { error: 'El archivo no tiene filas con datos debajo de los encabezados.' }

  const comun = (r: Record<string, string>) => ({ ciclo: normalizarCiclo(r.ciclo), tema: r.tema, valor: r.valor, generadoconia: undefined, generadoConIA: esSi(r.ia ?? r.generadoconia ?? '') })
  const sinExtra = <T extends object>(o: T) => { const { generadoconia: _x, ...resto } = o as T & { generadoconia?: unknown }; return resto }

  if (tipo === 'refranes') return { items: t.registros.map(r => sinExtra({ texto: r.texto, significado: r.significado, ejemplo: r.ejemplo, ...comun(r) })) }
  if (tipo === 'poemas') return { items: t.registros.map(r => sinExtra({ titulo: r.titulo, autor: r.autor, texto: r.texto, ...comun(r) })) }
  return {
    items: t.registros.map(r => {
      const nums = t.columnas.map(c => /^pagina(\d+)$/.exec(c)?.[1]).filter((n): n is string => !!n).map(Number).sort((a, b) => a - b)
      const paginas = nums.filter(n => r[`pagina${n}`]).map((n, i) => ({ orden: i + 1, texto: r[`pagina${n}`], ilustracionUrl: r[`ilustracion${n}`] || null }))
      return sinExtra({ titulo: r.titulo, portadaUrl: r.portada || null, paginas, ...comun(r) })
    }),
  }
}

/** Plantillas para descargar: con BOM y ";" para que Excel en español las abra bien. */
export function plantilla(tipo: TipoCarga): string {
  const filas: Record<TipoCarga, string[][]> = {
    refranes: [['texto', 'significado', 'ejemplo', 'ciclo', 'tema', 'valor'],
      ['Más vale tarde que nunca', 'Es mejor hacer algo tarde que no hacerlo.', 'Llegué tarde, pero más vale tarde que nunca.', 'Primero', 'Responsabilidad', 'Perseverancia']],
    poemas: [['titulo', 'autor', 'texto', 'ciclo', 'tema', 'valor'],
      ['La luna', 'Docente Uno', 'La luna sale de noche\ncon su luz de plata', 'Primero', 'Naturaleza', 'Gratitud']],
    cuentos: [['titulo', 'ciclo', 'tema', 'valor', 'portada', 'pagina1', 'pagina2', 'pagina3'],
      ['El patito perdido', 'Primero', 'Animales', 'Solidaridad', '', 'Un patito se perdió en el parque.', 'Una niña lo encontró.', 'Todos lo ayudaron a volver a casa.']],
  }
  const esc = (c: string) => (/[;"\n\r]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)
  return '﻿' + filas[tipo].map(f => f.map(esc).join(';')).join('\r\n') + '\r\n'
}
