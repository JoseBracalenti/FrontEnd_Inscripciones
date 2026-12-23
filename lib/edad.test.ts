import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { calcularEdad, esMenor } from "./edad.ts"

// Fechas ficticias. "Hoy" se arma en la hora local del navegador, como new Date() en la página.
const hoy = (anio: number, mes: number, dia: number) => new Date(anio, mes - 1, dia, 12)

describe("calcularEdad", () => {
  test("cumple los años recién el día del cumpleaños", () => {
    assert.equal(calcularEdad("2008-12-23", hoy(2026, 12, 22)), 17)
    assert.equal(calcularEdad("2008-12-22", hoy(2026, 12, 22)), 18)
    assert.equal(calcularEdad("2008-11-30", hoy(2026, 12, 22)), 18)
    assert.equal(calcularEdad("2009-01-01", hoy(2026, 12, 22)), 17)
  })

  test("el día del cumpleaños no se corre al anterior por la zona horaria", () => {
    // Con new Date("2008-12-22") en UTC-3 daba 17: medianoche UTC es el 21 a las 21 hs
    assert.equal(calcularEdad("2008-12-22", new Date(2026, 11, 22, 0, 30)), 18)
  })

  test("29 de febrero: en un año no bisiesto los cumple el 1 de marzo, como ChronoUnit.YEARS del backend", () => {
    assert.equal(calcularEdad("2008-02-29", hoy(2026, 2, 28)), 17)
    assert.equal(calcularEdad("2008-02-29", hoy(2026, 3, 1)), 18)
    assert.equal(calcularEdad("2008-02-29", hoy(2028, 2, 29)), 20)
  })

  test("acepta la fecha con hora y no inventa una edad sin fecha", () => {
    assert.equal(calcularEdad("2008-12-22T00:00:00", hoy(2026, 12, 22)), 18)
    assert.equal(calcularEdad("", hoy(2026, 12, 22)), null)
    assert.equal(calcularEdad(null), null)
    assert.equal(calcularEdad("22/12/2008", hoy(2026, 12, 22)), null)
  })
})

describe("esMenor", () => {
  test("menor hasta el día en que cumple 18; sin fecha cuenta como mayor", () => {
    assert.equal(esMenor("2008-12-23", hoy(2026, 12, 22)), true)
    assert.equal(esMenor("2008-12-22", hoy(2026, 12, 22)), false)
    assert.equal(esMenor("", hoy(2026, 12, 22)), false)
    assert.equal(esMenor(undefined), false)
  })
})
