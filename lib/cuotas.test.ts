import { describe, test } from "node:test"
import assert from "node:assert/strict"
import {
  compararCuotas,
  cuponInicial,
  esCuotaPagable,
  esUrlPagoValida,
  estadoCuponInicial,
  PAGO_ONLINE_NO_HABILITADO,
  resultadoUrlPago,
} from "./cuotas.ts"
import type { CuotaEstadoCuentaDto, EstadoCuentaResponse, InscripcionDeudaDto } from "./deuda.types.ts"

// Datos ficticios
function cuota(numeroCuota: number | null, datos: Partial<CuotaEstadoCuentaDto> = {}): CuotaEstadoCuentaDto {
  return {
    cuotaId: 500 + (numeroCuota ?? 0),
    numeroCuota,
    nroReferencia: 9000 + (numeroCuota ?? 0),
    concepto: `Cuota ${numeroCuota}/10 - Matrícula 2027`,
    fechaVencimiento1: numeroCuota != null ? `2027-${String(numeroCuota + 2).padStart(2, "0")}-10` : null,
    fechaVencimiento2: null,
    montoBase: 25750,
    recargoCalculado: 0,
    montoPagado: 0,
    saldoRestante: 25750,
    estado: "A_VENCER",
    sinCargo: false,
    ...datos,
  }
}

function inscripcion(inscripcionId: number, cuotas: CuotaEstadoCuentaDto[]): InscripcionDeudaDto {
  return { inscripcionId, cicloLectivo: 2027, cursoNombre: "Piano 1", cuotas }
}

function estadoCuenta(...inscripciones: InscripcionDeudaDto[]): EstadoCuentaResponse {
  return {
    alumnoId: 1,
    fechaConsulta: "2026-12-23T10:00:00",
    resumenGlobal: { totalDeudaVencida: 0, totalDeudaPendiente: 0 },
    inscripciones,
  }
}

describe("esCuotaPagable", () => {
  test("impaga, con saldo y con número de referencia", () => {
    assert.equal(esCuotaPagable(cuota(1)), true)
    assert.equal(esCuotaPagable(cuota(1, { estado: "VENCIDA" })), true, "el 409 de pasado el 2.º vencimiento lo da el backend")
  })

  test("no se ofrece si está pagada, es sin cargo, no tiene saldo o no tiene número de referencia", () => {
    assert.equal(esCuotaPagable(cuota(1, { estado: "PAGADA", saldoRestante: 0 })), false)
    assert.equal(esCuotaPagable(cuota(1, { sinCargo: true, estado: "PAGADA", saldoRestante: 0 })), false)
    assert.equal(esCuotaPagable(cuota(1, { saldoRestante: 0 })), false)
    assert.equal(esCuotaPagable(cuota(1, { nroReferencia: null })), false)
  })
})

describe("resultadoUrlPago", () => {
  test("una URL https se abre", () => {
    const url = "https://pagos.asjservicios.com.ar:8092/?E=7462&B=123"
    assert.deepEqual(resultadoUrlPago(url), { tipo: "abierto", url })
    assert.equal(esUrlPagoValida(url), true)
  })

  test("sin URL: el pago online todavía no está habilitado y queda el volante", () => {
    assert.deepEqual(resultadoUrlPago(null), { tipo: "error", mensaje: PAGO_ONLINE_NO_HABILITADO, irATesoreria: false })
    assert.deepEqual(resultadoUrlPago(undefined), { tipo: "error", mensaje: PAGO_ONLINE_NO_HABILITADO, irATesoreria: false })
  })

  test("una URL que no es https no se abre", () => {
    for (const url of ["http://pagos.example.com/?B=1", "javascript:alert(1)", ""]) {
      const resultado = resultadoUrlPago(url)
      assert.equal(resultado.tipo, "error", url)
      assert.notEqual(resultado.tipo === "error" && resultado.mensaje, PAGO_ONLINE_NO_HABILITADO, url)
    }
  })
})

describe("cuponInicial", () => {
  test("es la cuota de número más bajo, aunque no venga primera", () => {
    const cuotas = [cuota(3), cuota(1), cuota(2)]
    assert.equal(cuponInicial(cuotas)?.numeroCuota, 1)
    assert.deepEqual(
      cuotas.map((c) => c.numeroCuota),
      [3, 1, 2],
      "no reordena la lista que recibe"
    )
  })

  test("en contado es la única cuota", () => {
    assert.equal(cuponInicial([cuota(1, { concepto: "Cuota 1/1 - Matrícula 2027" })])?.concepto, "Cuota 1/1 - Matrícula 2027")
  })

  test("sin número de cuota va al final; entre ellas manda el primer vencimiento y después el cuotaId", () => {
    const sinNumeroTemprana = cuota(null, { cuotaId: 7, fechaVencimiento1: "2027-01-10" })
    const sinNumeroTardia = cuota(null, { cuotaId: 3, fechaVencimiento1: "2027-02-10" })
    const sinNumeroNiFecha = cuota(null, { cuotaId: 1, fechaVencimiento1: null })
    assert.equal(cuponInicial([sinNumeroTemprana, cuota(2)])?.numeroCuota, 2)
    assert.equal(cuponInicial([sinNumeroNiFecha, sinNumeroTardia, sinNumeroTemprana]), sinNumeroTemprana)
    assert.equal(compararCuotas(sinNumeroTardia, sinNumeroNiFecha) < 0, true)
    assert.equal(compararCuotas(cuota(1, { cuotaId: 2 }), cuota(1, { cuotaId: 9 })) < 0, true)
  })

  test("con el mismo número de cuota manda el primer vencimiento antes que el cuotaId", () => {
    const vencePrimero = cuota(1, { cuotaId: 900, fechaVencimiento1: "2027-03-10" })
    const venceDespues = cuota(1, { cuotaId: 100, fechaVencimiento1: "2027-04-10" })
    assert.equal(cuponInicial([venceDespues, vencePrimero]), vencePrimero)
    // Mismo número y mismo vencimiento: la de alta anterior (cuotaId menor)
    const altaAnterior = cuota(1, { cuotaId: 100 })
    const altaPosterior = cuota(1, { cuotaId: 900 })
    assert.equal(cuponInicial([altaPosterior, altaAnterior]), altaAnterior)
  })

  test("sin cuotas (lista vacía o ausente) no hay cupón", () => {
    assert.equal(cuponInicial([]), null)
    assert.equal(cuponInicial(null), null)
    assert.equal(cuponInicial(undefined), null)
  })
})

describe("estadoCuponInicial", () => {
  test("la cuota 1 impaga de la inscripción recién hecha se puede pagar", () => {
    const estado = estadoCuponInicial(
      estadoCuenta(inscripcion(10, [cuota(1, { nroReferencia: 1111 })]), inscripcion(42, [cuota(2), cuota(1)])),
      42
    )
    assert.equal(estado.tipo, "pagable")
    assert.equal(estado.tipo === "pagable" && estado.nroReferencia, 9001)
  })

  test("sin estado de cuenta (cuenta sin ficha o error) o sin id de inscripción no está disponible", () => {
    assert.deepEqual(estadoCuponInicial(null, 42), { tipo: "no-disponible" })
    assert.deepEqual(estadoCuponInicial(estadoCuenta(inscripcion(42, [cuota(1)])), null), { tipo: "no-disponible" })
  })

  test("si el estado de cuenta todavía no trae la inscripción o sus cuotas no está disponible", () => {
    assert.deepEqual(estadoCuponInicial(estadoCuenta(), 42), { tipo: "no-disponible" })
    assert.deepEqual(estadoCuponInicial(estadoCuenta(inscripcion(10, [cuota(1)])), 42), { tipo: "no-disponible" })
    assert.deepEqual(estadoCuponInicial(estadoCuenta(inscripcion(42, [])), 42), { tipo: "no-disponible" })
  })

  test("con la cuota 1 pagada o sin cargo no ofrece la 2 como cupón inicial", () => {
    const pagada = cuota(1, { estado: "PAGADA", montoPagado: 25750, saldoRestante: 0 })
    assert.deepEqual(estadoCuponInicial(estadoCuenta(inscripcion(42, [cuota(2), pagada])), 42), {
      tipo: "sin-saldo",
      cuota: pagada,
    })
    const sinCargo = cuota(1, { sinCargo: true, estado: "PAGADA", saldoRestante: 0 })
    assert.equal(estadoCuponInicial(estadoCuenta(inscripcion(42, [sinCargo, cuota(2)])), 42).tipo, "sin-saldo")
  })

  test("la cuota 1 PAGADA alcanza aunque figure con saldo", () => {
    // Cada condición de «ya no debe» por separado: acá solo el estado PAGADA, con saldo mayor a 0 y sin cargo en false
    const pagadaConSaldo = cuota(1, { estado: "PAGADA", saldoRestante: 25750 })
    assert.deepEqual(estadoCuponInicial(estadoCuenta(inscripcion(42, [pagadaConSaldo, cuota(2)])), 42), {
      tipo: "sin-saldo",
      cuota: pagadaConSaldo,
    })
  })

  test("la cuota 1 impaga sin número de referencia se paga en tesorería", () => {
    const sinReferencia = cuota(1, { nroReferencia: null })
    assert.deepEqual(estadoCuponInicial(estadoCuenta(inscripcion(42, [sinReferencia, cuota(2)])), 42), {
      tipo: "en-tesoreria",
      cuota: sinReferencia,
    })
  })

  test("con la cuota 1 sin saldo, aunque no figure pagada, no hay cupón que pagar ni se ofrece la 2", () => {
    const sinSaldo = cuota(1, { saldoRestante: 0, montoPagado: 25750 })
    assert.deepEqual(estadoCuponInicial(estadoCuenta(inscripcion(42, [cuota(2), sinSaldo])), 42), {
      tipo: "sin-saldo",
      cuota: sinSaldo,
    })
  })

  test("si la cuota 1 ya no debe, falte o no el número de referencia, no va a tesorería", () => {
    const pagadaSinReferencia = cuota(1, { estado: "PAGADA", saldoRestante: 0, nroReferencia: null })
    assert.equal(estadoCuponInicial(estadoCuenta(inscripcion(42, [pagadaSinReferencia, cuota(2)])), 42).tipo, "sin-saldo")
    const sinCargoSinReferencia = cuota(1, { sinCargo: true, nroReferencia: null })
    assert.equal(estadoCuponInicial(estadoCuenta(inscripcion(42, [sinCargoSinReferencia])), 42).tipo, "sin-saldo")
  })

  test("el cupón es la cuota 1 aunque venga después en la lista y esté en mora", () => {
    const primera = cuota(1, { estado: "EN_MORA" })
    const estado = estadoCuponInicial(estadoCuenta(inscripcion(42, [cuota(3), cuota(2), primera])), 42)
    assert.deepEqual(estado, { tipo: "pagable", cuota: primera, nroReferencia: 9001 })
  })

  test("tolera un estado de cuenta incompleto: sin estado, sin id o sin la lista de inscripciones o de cuotas", () => {
    assert.deepEqual(estadoCuponInicial(undefined, 42), { tipo: "no-disponible" })
    assert.deepEqual(estadoCuponInicial(estadoCuenta(inscripcion(42, [cuota(1)])), undefined), { tipo: "no-disponible" })
    const sinInscripciones = { ...estadoCuenta(), inscripciones: undefined } as unknown as EstadoCuentaResponse
    assert.deepEqual(estadoCuponInicial(sinInscripciones, 42), { tipo: "no-disponible" })
    const inscripcionesNull = { ...estadoCuenta(), inscripciones: null } as unknown as EstadoCuentaResponse
    assert.deepEqual(estadoCuponInicial(inscripcionesNull, 42), { tipo: "no-disponible" })
    const sinCuotas = { ...inscripcion(42, []), cuotas: undefined } as unknown as InscripcionDeudaDto
    assert.deepEqual(estadoCuponInicial(estadoCuenta(sinCuotas), 42), { tipo: "no-disponible" })
  })
})
