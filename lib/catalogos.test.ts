import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { catalogosDesdeRespuesta } from "./catalogos.ts"

const CONTRATO = {
  tipoDocumento: ["DNI"],
  sexo: ["Femenino", "Masculino", "X"],
  parentesco: ["Madre", "Padre", "Tutor"],
  parentescoAdulto: ["Madre", "Padre", "Tutor", "Otro"],
  nivelEscolar: ["Primario", "Secundario", "Terciario", "Universitario"],
}

describe("catalogosDesdeRespuesta", () => {
  test("acepta el cuerpo del GET y conserva el orden de cada lista", () => {
    assert.deepEqual(catalogosDesdeRespuesta(CONTRATO), CONTRATO)
  })

  test("una lista vacía es válida: el servicio solo manda valores activos", () => {
    const vacio = { tipoDocumento: [], sexo: [], parentesco: [], parentescoAdulto: [], nivelEscolar: [] }
    assert.deepEqual(catalogosDesdeRespuesta(vacio), vacio)
  })

  test("si falta una lista o no es de textos, no inventa un respaldo", () => {
    assert.equal(catalogosDesdeRespuesta(null), null)
    assert.equal(catalogosDesdeRespuesta({}), null)
    assert.equal(catalogosDesdeRespuesta({ ...CONTRATO, sexo: undefined }), null)
    assert.equal(catalogosDesdeRespuesta({ ...CONTRATO, parentesco: "Madre" }), null)
    assert.equal(catalogosDesdeRespuesta({ ...CONTRATO, parentescoAdulto: undefined }), null)
    assert.equal(catalogosDesdeRespuesta({ ...CONTRATO, nivelEscolar: [1, 2] }), null)
    assert.equal(catalogosDesdeRespuesta({ ...CONTRATO, tipoDocumento: [null] }), null)
  })

  test("deja de lado claves que no son del contrato", () => {
    assert.deepEqual(catalogosDesdeRespuesta({ ...CONTRATO, extra: ["x"] }), CONTRATO)
  })
})
