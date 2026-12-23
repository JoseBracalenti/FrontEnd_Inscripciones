import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { anchosItf, barrasItf, MODULOS_ZONA_SILENCIO } from "./codigo-barras-itf.ts"

// Tabla de la simbología escrita aparte de la implementación, para que la prueba no se valide contra sí misma
const PATRONES_ITF = ["NNWWN", "WNNNW", "NWNNW", "WWNNN", "NNWNW", "WNWNN", "NWWNN", "NNNWW", "WNNWN", "NWNWN"]

// Código ficticio de 54 dígitos (no es un volante real)
const CODIGO_FICTICIO = "123456789012345678901234567890123456789012345678901234"

function letras(anchos: number[]): string {
  return anchos.map((a) => (a === 1 ? "N" : a === 3 ? "W" : "?")).join("")
}

/** Decodifica los anchos de vuelta a dígitos: barras de un par = primer dígito, espacios = segundo. */
function decodificar(anchos: number[]): string {
  assert.equal(letras(anchos.slice(0, 4)), "NNNN", "inicio")
  assert.equal(letras(anchos.slice(-3)), "WNN", "fin")
  const cuerpo = anchos.slice(4, -3)
  assert.equal(cuerpo.length % 10, 0)
  let digitos = ""
  for (let i = 0; i < cuerpo.length; i += 10) {
    const par = cuerpo.slice(i, i + 10)
    const barras = letras(par.filter((_, j) => j % 2 === 0))
    const espacios = letras(par.filter((_, j) => j % 2 === 1))
    digitos += String(PATRONES_ITF.indexOf(barras)) + String(PATRONES_ITF.indexOf(espacios))
  }
  return digitos
}

describe("anchosItf", () => {
  test("secuencia de anchos de un código corto, armada a mano", () => {
    // inicio | 1 en barras (WNNNW) con 2 en espacios (NWNNW) | 3 en barras (WWNNN) con 4 en espacios (NNWNW) | fin
    assert.deepEqual(anchosItf("1234"), [
      1, 1, 1, 1,
      3, 1, 1, 3, 1, 1, 1, 1, 3, 3,
      3, 1, 3, 1, 1, 3, 1, 1, 1, 3,
      3, 1, 1,
    ])
  })

  test("cada dígito se codifica con su patrón", () => {
    // 00, 11, ..., 99: barras y espacios repiten el patrón del dígito
    for (let d = 0; d <= 9; d++) {
      const anchos = anchosItf(`${d}${d}`)
      const par = anchos.slice(4, 14)
      assert.equal(letras(par.filter((_, j) => j % 2 === 0)), PATRONES_ITF[d], `barras del ${d}`)
      assert.equal(letras(par.filter((_, j) => j % 2 === 1)), PATRONES_ITF[d], `espacios del ${d}`)
    }
  })

  test("el código de 54 dígitos se decodifica igual y mide 495 módulos", () => {
    const anchos = anchosItf(CODIGO_FICTICIO)
    assert.equal(anchos.length, 4 + 27 * 10 + 3)
    assert.equal(anchos.length % 2, 1, "empieza y termina con barra")
    assert.ok(anchos.every((a) => a === 1 || a === 3), "solo angostos y anchos, relación 3:1")
    assert.equal(anchos.reduce((total, a) => total + a, 0), 4 + 27 * 18 + 5)
    assert.equal(decodificar(anchos), CODIGO_FICTICIO)
  })

  test("rechaza una cantidad impar de dígitos o caracteres que no son dígitos", () => {
    assert.throws(() => anchosItf("123"))
    assert.throws(() => anchosItf(""))
    assert.throws(() => anchosItf("12a4"))
    assert.throws(() => anchosItf("12 34"))
  })
})

describe("barrasItf", () => {
  test("ubica las barras después de la zona de silencio y la suma a los dos lados", () => {
    const { barras, anchoTotal } = barrasItf("1234")
    assert.equal(barras.length, 14)
    assert.deepEqual(barras.slice(0, 3), [
      { x: MODULOS_ZONA_SILENCIO, ancho: 1 },
      { x: MODULOS_ZONA_SILENCIO + 2, ancho: 1 },
      { x: MODULOS_ZONA_SILENCIO + 4, ancho: 3 },
    ])
    const ultima = barras[barras.length - 1]
    assert.equal(ultima.x + ultima.ancho + MODULOS_ZONA_SILENCIO, anchoTotal)
    assert.equal(anchoTotal, 45 + 2 * MODULOS_ZONA_SILENCIO)
  })

  test("el código de 54 dígitos ocupa 515 módulos con la zona de silencio", () => {
    assert.equal(barrasItf(CODIGO_FICTICIO).anchoTotal, 495 + 2 * MODULOS_ZONA_SILENCIO)
  })
})
