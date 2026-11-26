import { describe, expect, it } from 'vitest'
import { aTabla, convertir, decodificar, detectarSeparador, normalizarCiclo, parseCsv, plantilla } from './csv'

describe('lectura de CSV', () => {
  it('detecta el separador de Excel en español (;) y el de coma', () => {
    expect(detectarSeparador('a;b;c')).toBe(';')
    expect(detectarSeparador('a,b,c')).toBe(',')
    expect(detectarSeparador('"a,b";c;d')).toBe(';') // la coma dentro de comillas no cuenta
  })
  it('lee comillas, comillas escapadas y saltos de línea dentro de una celda', () => {
    const f = parseCsv('﻿a;b\r\n"uno; dos";"dijo ""hola"""\r\n"línea 1\nlínea 2";x\r\n')
    expect(f).toEqual([['a', 'b'], ['uno; dos', 'dijo "hola"'], ['línea 1\nlínea 2', 'x']])
  })
  it('descarta las filas vacías que Excel deja al final', () => {
    expect(parseCsv('a;b\n1;2\n;;\n\n')).toEqual([['a', 'b'], ['1', '2']])
  })
  it('decodifica UTF-8 y, si no lo es, Windows-1252', () => {
    expect(decodificar(new TextEncoder().encode('canción').buffer)).toBe('canción')
    const ansi = new Uint8Array([0x63, 0x61, 0x6e, 0x63, 0x69, 0xf3, 0x6e]) // "canción" en Windows-1252
    expect(decodificar(ansi.buffer)).toBe('canción')
  })
})

describe('conversión a la API', () => {
  it('normaliza el ciclo y los encabezados con tildes o mayúsculas', () => {
    expect(['Primero', '1', 'Primer ciclo', 'primer ciclo (1° a 3°)', 'Segundo', '2', '4° a 6°'].map(normalizarCiclo))
      .toEqual(['Primero', 'Primero', 'Primero', 'Primero', 'Segundo', 'Segundo', 'Segundo'])
    const t = aTabla(parseCsv('Texto;Significado;EJEMPLO;Ciclo;Tema;Valor;IA\nA;B;C;1;T;V;Sí'))
    const r = convertir('refranes', t)
    expect('items' in r && r.items[0]).toEqual({ texto: 'A', significado: 'B', ejemplo: 'C', ciclo: 'Primero', tema: 'T', valor: 'V', generadoConIA: true })
  })
  it('avisa qué columnas faltan', () => {
    const r = convertir('refranes', aTabla(parseCsv('texto;ciclo\nA;1')))
    expect('error' in r && r.error).toContain('significado')
  })
  it('un cuento junta las columnas pagina1..N y omite las vacías', () => {
    const r = convertir('cuentos', aTabla(parseCsv('titulo;ciclo;tema;valor;pagina1;pagina2;pagina3\nEl cuento;2;T;V;Uno;;Tres')))
    expect('items' in r && (r.items[0] as { paginas: unknown[] }).paginas).toEqual([
      { orden: 1, texto: 'Uno', ilustracionUrl: null }, { orden: 2, texto: 'Tres', ilustracionUrl: null }])
  })
  it('rechaza un archivo sin datos', () => {
    expect('error' in convertir('poemas', aTabla(parseCsv('titulo;autor;texto;ciclo;tema;valor')))).toBe(true)
  })
  it('las plantillas descargables se vuelven a leer bien', () => {
    for (const tipo of ['refranes', 'poemas', 'cuentos'] as const) {
      const r = convertir(tipo, aTabla(parseCsv(plantilla(tipo))))
      expect('items' in r && r.items.length).toBe(1)
    }
  })
})
