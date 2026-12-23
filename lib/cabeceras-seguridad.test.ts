import { describe, test } from "node:test"
import assert from "node:assert/strict"
import nextConfig from "../next.config.mjs"

// Vive en lib/ para que lo levante el patrón de npm test (lib/**/*.test.ts), aunque prueba next.config.mjs
async function cabecerasDeTodasLasRutas(): Promise<Map<string, string>> {
  assert.ok(nextConfig.headers, "next.config.mjs no define headers()")
  const reglas = await nextConfig.headers()
  const todasLasRutas = reglas.filter((regla) => regla.source === "/:path*" && !regla.has && !regla.missing)
  assert.equal(todasLasRutas.length, 1, "falta una regla única para /:path* (todas las rutas, incluido /)")
  return new Map(todasLasRutas[0].headers.map(({ key, value }) => [key.toLowerCase(), value]))
}

describe("cabeceras de seguridad del portal", () => {
  test("ninguna página del portal se puede meter en un marco ajeno (login y registro piden contraseña)", async () => {
    const cabeceras = await cabecerasDeTodasLasRutas()
    assert.equal(cabeceras.get("x-frame-options"), "DENY")
    assert.equal(cabeceras.get("content-security-policy"), "frame-ancestors 'none'")
  })

  test("el navegador no adivina tipos de archivo ni manda la dirección completa a otros sitios", async () => {
    const cabeceras = await cabecerasDeTodasLasRutas()
    assert.equal(cabeceras.get("x-content-type-options"), "nosniff")
    assert.equal(cabeceras.get("referrer-policy"), "strict-origin-when-cross-origin")
  })
})
