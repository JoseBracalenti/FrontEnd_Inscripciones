import { describe, test } from "node:test"
import assert from "node:assert/strict"
import {
  AYUDA_SIN_CONFIRMAR,
  presentacionInscripcionHistoria,
  varianteSituacion,
} from "./historia.ts"
import type { InscripcionParaPresentacion } from "./historia.ts"

// Datos ficticios
function insc(datos: Partial<InscripcionParaPresentacion> = {}): InscripcionParaPresentacion {
  return {
    estadoInscripcion: "FINALIZADA",
    estadoPromocion: "PROMOVIDO",
    ...datos,
  }
}

describe("varianteSituacion", () => {
  test("PROMOVIDO es default; SIN_CONFIRMAR y DEBE_RENDIR_EXAMEN son secondary; el resto outline", () => {
    assert.equal(varianteSituacion("PROMOVIDO"), "default")
    assert.equal(varianteSituacion("SIN_CONFIRMAR"), "secondary")
    assert.equal(varianteSituacion("DEBE_RENDIR_EXAMEN"), "secondary")
    for (const situacion of ["RECURSA", "EN_CURSO", "NO_PROMOVIO", "CURSADO", "ANULADA", "DESCONOCIDA", null]) {
      assert.equal(varianteSituacion(situacion), "outline", String(situacion))
    }
  })

  test("ninguna situación usa destructive", () => {
    for (const situacion of [
      "PROMOVIDO",
      "DEBE_RENDIR_EXAMEN",
      "RECURSA",
      "EN_CURSO",
      "NO_PROMOVIO",
      "SIN_CONFIRMAR",
      "CURSADO",
      "ANULADA",
      "SIN_CIERRE",
    ]) {
      assert.notEqual(varianteSituacion(situacion), "destructive", situacion)
    }
  })
})

describe("presentacionInscripcionHistoria", () => {
  test("si viene situacionTexto, se muestra ese texto y no estadoPromocion", () => {
    const presentacion = presentacionInscripcionHistoria(
      insc({
        situacion: "NO_PROMOVIO",
        situacionTexto: "No promovió, puede cursarla de nuevo",
        estadoPromocion: "RECURSA",
      })
    )
    assert.equal(presentacion.badgeTexto, "No promovió, puede cursarla de nuevo")
    assert.equal(presentacion.badgeVariant, "outline")
    assert.equal(presentacion.ayuda, null)
    assert.equal(presentacion.mostrarEstadoInscripcion, false)
    assert.notEqual(presentacion.badgeTexto, "desaprobó")
  })

  test("con una situación con resultado no se muestra el estado interno de la inscripción", () => {
    const conResultado = ["PROMOVIDO", "DEBE_RENDIR_EXAMEN", "RECURSA", "NO_PROMOVIO", "CURSADO", "SIN_CONFIRMAR", "ANULADA"]
    for (const situacion of conResultado) {
      for (const estadoInscripcion of ["ACTIVA", "FINALIZADA"]) {
        const p = presentacionInscripcionHistoria(insc({ situacion, situacionTexto: "Texto", estadoInscripcion }))
        assert.equal(p.mostrarEstadoInscripcion, false, `${situacion} ${estadoInscripcion}`)
      }
    }
    for (const situacion of ["EN_CURSO", "SIN_CIERRE"]) {
      const p = presentacionInscripcionHistoria(insc({ situacion, situacionTexto: "Texto", estadoInscripcion: "ACTIVA" }))
      assert.equal(p.mostrarEstadoInscripcion, true, situacion)
    }
  })

  test("las variantes de la situación siguen el contrato y ninguna es destructive", () => {
    const casos: { situacion: string; situacionTexto: string; variant: "default" | "secondary" | "outline" }[] = [
      { situacion: "PROMOVIDO", situacionTexto: "Promovido", variant: "default" },
      { situacion: "DEBE_RENDIR_EXAMEN", situacionTexto: "Debe rendir examen", variant: "secondary" },
      { situacion: "SIN_CONFIRMAR", situacionTexto: "Sin confirmar", variant: "secondary" },
      { situacion: "RECURSA", situacionTexto: "Recursa", variant: "outline" },
      { situacion: "EN_CURSO", situacionTexto: "En curso", variant: "outline" },
      { situacion: "CURSADO", situacionTexto: "Cursado", variant: "outline" },
      { situacion: "ANULADA", situacionTexto: "Anulada", variant: "outline" },
    ]
    for (const caso of casos) {
      const presentacion = presentacionInscripcionHistoria(
        insc({ situacion: caso.situacion, situacionTexto: caso.situacionTexto, estadoPromocion: "RECURSA" })
      )
      assert.equal(presentacion.badgeTexto, caso.situacionTexto, caso.situacion)
      assert.equal(presentacion.badgeVariant, caso.variant, caso.situacion)
      assert.notEqual(presentacion.badgeVariant, "destructive", caso.situacion)
    }
  })

  test("SIN_CIERRE no se muestra, aunque venga el texto y haya estadoPromocion", () => {
    const presentacion = presentacionInscripcionHistoria(
      insc({
        situacion: "SIN_CIERRE",
        situacionTexto: "Sin cierre",
        estadoPromocion: "EN_CURSO",
        estadoInscripcion: "ACTIVA",
      })
    )
    assert.equal(presentacion.badgeTexto, null)
    assert.equal(presentacion.badgeVariant, null)
    assert.equal(presentacion.ayuda, null)
    assert.equal(presentacion.mostrarEstadoInscripcion, true)
  })

  test("SIN_CONFIRMAR agrega la línea de ayuda", () => {
    const presentacion = presentacionInscripcionHistoria(
      insc({ situacion: "SIN_CONFIRMAR", situacionTexto: "Sin confirmar", estadoPromocion: null })
    )
    assert.equal(presentacion.ayuda, AYUDA_SIN_CONFIRMAR)
    assert.equal(presentacion.badgeTexto, "Sin confirmar")
  })

  test("si la cursada está anulada no se muestra también ABANDONADA", () => {
    const presentacion = presentacionInscripcionHistoria(
      insc({
        situacion: "ANULADA",
        situacionTexto: "Anulada",
        estadoInscripcion: "ABANDONADA",
        estadoPromocion: null,
      })
    )
    assert.equal(presentacion.badgeTexto, "Anulada")
    assert.equal(presentacion.mostrarEstadoInscripcion, false)
  })

  test("sin situacionTexto (servicio anterior) se deja estadoPromocion como hasta ahora", () => {
    const promovido = presentacionInscripcionHistoria(insc({ estadoPromocion: "PROMOVIDO" }))
    assert.equal(promovido.badgeTexto, "Promovido")
    assert.equal(promovido.badgeVariant, "default")

    const recursa = presentacionInscripcionHistoria(insc({ estadoPromocion: "RECURSA" }))
    assert.equal(recursa.badgeTexto, "Recursa")
    assert.equal(recursa.badgeVariant, "destructive")

    const enCurso = presentacionInscripcionHistoria(insc({ estadoPromocion: "EN_CURSO" }))
    assert.equal(enCurso.badgeTexto, "En curso")
    assert.equal(enCurso.badgeVariant, "outline")

    const sinCierre = presentacionInscripcionHistoria(insc({ estadoPromocion: null }))
    assert.equal(sinCierre.badgeTexto, null)
    assert.equal(sinCierre.mostrarEstadoInscripcion, true)
  })

  test("sin situacionTexto, ABANDONADA se sigue mostrando", () => {
    const presentacion = presentacionInscripcionHistoria(
      insc({ estadoInscripcion: "ABANDONADA", estadoPromocion: null })
    )
    assert.equal(presentacion.mostrarEstadoInscripcion, true)
    assert.equal(presentacion.badgeTexto, null)
  })

  test("situacionTexto vacío o en blanco se toma como que no viene", () => {
    assert.equal(
      presentacionInscripcionHistoria(insc({ situacionTexto: "", estadoPromocion: "PROMOVIDO" })).badgeTexto,
      "Promovido"
    )
    assert.equal(
      presentacionInscripcionHistoria(insc({ situacionTexto: "  ", estadoPromocion: "DEBE_RENDIR_EXAMEN" }))
        .badgeTexto,
      "Debe rendir examen"
    )
    assert.equal(
      presentacionInscripcionHistoria(insc({ situacionTexto: null, estadoPromocion: "EN_CURSO" })).badgeTexto,
      "En curso"
    )
  })

  test("un código de situación desconocido se muestra con su texto en outline", () => {
    const presentacion = presentacionInscripcionHistoria(
      insc({ situacion: "OTRA", situacionTexto: "Otra situación", estadoPromocion: "PROMOVIDO" })
    )
    assert.equal(presentacion.badgeTexto, "Otra situación")
    assert.equal(presentacion.badgeVariant, "outline")
  })
})
