import { describe, test } from "node:test"
import assert from "node:assert/strict"
import {
  contactoCargado,
  datosResponsable,
  errorResponsable,
  faltantesResponsable,
  mensajeLegible,
  RESPONSABLE_VACIO,
  type ResponsableForm,
} from "./registro.ts"

// Datos ficticios
const TUTOR: ResponsableForm = {
  ...RESPONSABLE_VACIO,
  nombre: " Ana ",
  apellido: "Pérez",
  tipoDocumento: "DNI",
  numeroDocumento: "20111222",
  fechaNacimiento: "1980-05-10",
  parentesco: "Madre",
  domicilio: "Calle Falsa 123",
  telefono: "3420000000",
  email: "ana.perez@example.com",
}
const DNI_ALUMNO = "45111222"

describe("faltantesResponsable", () => {
  test("al tutor de un menor le pide documento, fecha de nacimiento, domicilio, teléfono y email (P-26)", () => {
    assert.deepEqual(faltantesResponsable(datosResponsable(TUTOR, true), true), [])
    const soloNombre = datosResponsable({ ...RESPONSABLE_VACIO, nombre: "Ana", apellido: "Pérez" }, true)
    assert.deepEqual(faltantesResponsable(soloNombre, true), [
      "número de documento",
      "fecha de nacimiento",
      "domicilio",
      "teléfono",
      "email",
    ])
  })

  test("un espacio no cuenta como dato", () => {
    const conEspacios = datosResponsable({ ...TUTOR, domicilio: "   ", telefono: " " }, true)
    assert.deepEqual(faltantesResponsable(conEspacios, true), ["domicilio", "teléfono"])
  })

  test("al contacto de un mayor solo le pide nombre, apellido y teléfono (02-RF-19)", () => {
    const contacto = datosResponsable({ ...RESPONSABLE_VACIO, nombre: "Ana", apellido: "Pérez", telefono: "342" }, false)
    assert.deepEqual(faltantesResponsable(contacto, false), [])
    const sinTelefono = datosResponsable({ ...RESPONSABLE_VACIO, nombre: "Ana", email: "ana@example.com" }, false)
    assert.deepEqual(faltantesResponsable(sinTelefono, false), ["apellido", "teléfono"])
  })
})

describe("errorResponsable", () => {
  test("el responsable no puede tener el documento del alumno", () => {
    const mismoDni = datosResponsable({ ...TUTOR, numeroDocumento: DNI_ALUMNO }, true)
    assert.equal(errorResponsable(mismoDni, true, DNI_ALUMNO), "El documento del responsable no puede ser el mismo que el tuyo")
    assert.equal(errorResponsable(datosResponsable(TUTOR, true), true, DNI_ALUMNO), null)
  })

  test("el email, si está, con el formato que controla el backend", () => {
    const sinDominio = datosResponsable({ ...TUTOR, email: "ana@localhost" }, true)
    assert.equal(errorResponsable(sinDominio, true, DNI_ALUMNO), "El email del responsable no es válido")
    const contacto = datosResponsable({ ...RESPONSABLE_VACIO, nombre: "Ana", apellido: "Pérez", telefono: "342", email: "ana" }, false)
    assert.equal(errorResponsable(contacto, false, DNI_ALUMNO), "El email del contacto de emergencia no es válido")
  })
})

describe("datosResponsable", () => {
  test("recorta los espacios y no manda los campos vacíos", () => {
    assert.deepEqual(datosResponsable(TUTOR, true), {
      nombre: "Ana",
      apellido: "Pérez",
      tipoDocumento: "DNI",
      numeroDocumento: "20111222",
      fechaNacimiento: "1980-05-10",
      parentesco: "Madre",
      domicilio: "Calle Falsa 123",
      telefono: "3420000000",
      email: "ana.perez@example.com",
    })
  })

  test("de un mayor manda solo los campos de contacto, aunque haya cargado otros como menor", () => {
    assert.deepEqual(datosResponsable(TUTOR, false), {
      nombre: "Ana",
      apellido: "Pérez",
      parentesco: "Madre",
      telefono: "3420000000",
      email: "ana.perez@example.com",
    })
  })
})

describe("contactoCargado", () => {
  test("un mayor que no escribió nada en su contacto no lo manda", () => {
    assert.equal(contactoCargado(RESPONSABLE_VACIO), false)
    assert.equal(contactoCargado({ ...RESPONSABLE_VACIO, nombre: "  " }), false)
    assert.equal(contactoCargado({ ...RESPONSABLE_VACIO, telefono: "342" }), true)
  })

  test("lo que no se le muestra a un mayor no cuenta", () => {
    assert.equal(contactoCargado({ ...RESPONSABLE_VACIO, domicilio: "Calle Falsa 123", tipoDocumento: "DNI" }), false)
  })
})

describe("mensajeLegible", () => {
  test("saca los nombres de campo de un 400 de validación", () => {
    assert.equal(
      mensajeLegible("responsable.fechaNacimiento: Fecha de nacimiento del responsable es requerida; responsable.email: Email del responsable es requerido"),
      "Fecha de nacimiento del responsable es requerida. Email del responsable es requerido",
    )
    assert.equal(mensajeLegible("alumno.email: El email no es válido; username: Username es requerido para el acceso"),
      "El email no es válido. Username es requerido para el acceso")
  })

  test("deja igual los mensajes que no son de un campo", () => {
    assert.equal(mensajeLegible("El email ya está en uso: ana@example.com"), "El email ya está en uso: ana@example.com")
    assert.equal(
      mensajeLegible("Si el alumno es menor de edad se requieren los datos del padre, madre o tutor responsable."),
      "Si el alumno es menor de edad se requieren los datos del padre, madre o tutor responsable.",
    )
  })
})
