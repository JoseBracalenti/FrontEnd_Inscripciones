import { describe, test } from "node:test"
import assert from "node:assert/strict"
import { isTokenExpired, sesionGuardada } from "./token-storage.ts"

// Tokens ficticios: solo importa el exp del payload (en segundos), la firma no se verifica en el navegador
function jwt(payload: Record<string, unknown>): string {
  const parte = (obj: unknown) => Buffer.from(JSON.stringify(obj)).toString("base64url")
  return `${parte({ alg: "HS256", typ: "JWT" })}.${parte(payload)}.firma`
}

const MINUTO = 60 * 1000
const emitido = Date.UTC(2026, 11, 23, 15, 0, 0)
/** Access token de 15 minutos y refresh token de 7 días, como los emite Servicio_Autenticacion */
const access = jwt({ sub: "alumno", exp: (emitido + 15 * MINUTO) / 1000 })
const refresh = jwt({ sub: "alumno", type: "refresh", exp: (emitido + 7 * 24 * 60 * MINUTO) / 1000 })

describe("isTokenExpired", () => {
  test("da el token por vencido un minuto antes del exp", () => {
    assert.equal(isTokenExpired(access, emitido + 13 * MINUTO), false)
    assert.equal(isTokenExpired(access, emitido + 14 * MINUTO - 1), false)
    assert.equal(isTokenExpired(access, emitido + 14 * MINUTO), true)
    assert.equal(isTokenExpired(access, emitido + 20 * MINUTO), true)
  })

  test("un token ilegible o sin exp cuenta como vencido", () => {
    assert.equal(isTokenExpired(null, emitido), true)
    assert.equal(isTokenExpired("no-es-un-jwt", emitido), true)
    assert.equal(isTokenExpired(jwt({ sub: "alumno" }), emitido), true)
  })
})

describe("sesionGuardada", () => {
  test("con el access token vigente no hace falta renovar", () => {
    assert.equal(sesionGuardada(access, refresh, emitido + 5 * MINUTO), "vigente")
  })

  test("con el access token vencido y el refresh vigente renueva en vez de cerrar la sesión", () => {
    // La pestaña del volante abierta a los 14 minutos: antes se borraban los tokens de todas las pestañas
    assert.equal(sesionGuardada(access, refresh, emitido + 14 * MINUTO), "renovar")
    assert.equal(sesionGuardada(access, refresh, emitido + 3 * 60 * MINUTO), "renovar")
    assert.equal(sesionGuardada("no-es-un-jwt", refresh, emitido), "renovar")
  })

  test("sin refresh token, o con el refresh también vencido, no hay sesión", () => {
    assert.equal(sesionGuardada(access, null, emitido + 20 * MINUTO), "sin-sesion")
    assert.equal(sesionGuardada(access, refresh, emitido + 8 * 24 * 60 * MINUTO), "sin-sesion")
  })

  test("sin access token no hay sesión, aunque quede un refresh guardado", () => {
    assert.equal(sesionGuardada(null, refresh, emitido), "sin-sesion")
    assert.equal(sesionGuardada(null, null, emitido), "sin-sesion")
  })
})
