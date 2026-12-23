import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { enumerar, formatFecha, formatPesos } from "./formato.ts"

describe("formatPesos", () => {
  test("separador de miles y 2 decimales es-AR", () => {
    // Intl separa el signo con un espacio duro
    assert.equal(formatPesos(25750), "$\u00a025.750,00")
    assert.equal(formatPesos(1234567.5), "$\u00a01.234.567,50")
    assert.equal(formatPesos(0), "$\u00a00,00")
  })

  test("sin importe muestra una raya", () => {
    assert.equal(formatPesos(null), "—")
    assert.equal(formatPesos(undefined), "—")
    assert.equal(formatPesos(Number.NaN), "—")
  })
})

describe("formatFecha", () => {
  test("dd/mm/aaaa sin correrse un día por la zona horaria", () => {
    assert.equal(formatFecha("2027-03-10"), "10/03/2027")
    assert.equal(formatFecha("2026-12-22T21:43:05.123"), "22/12/2026")
  })

  test("sin fecha muestra una raya y deja igual lo que no reconoce", () => {
    assert.equal(formatFecha(null), "—")
    assert.equal(formatFecha(""), "—")
    assert.equal(formatFecha("a confirmar"), "a confirmar")
  })
})

describe("enumerar", () => {
  test("une con comas y una y final", () => {
    assert.equal(enumerar([]), "")
    assert.equal(enumerar(["DNI"]), "DNI")
    assert.equal(enumerar(["DNI", "teléfono"]), "DNI y teléfono")
    assert.equal(enumerar(["nombre", "DNI", "teléfono"]), "nombre, DNI y teléfono")
  })
})
