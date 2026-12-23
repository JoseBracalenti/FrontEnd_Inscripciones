/**
 * Browser-only token storage (localStorage + auth cookie for middleware).
 * All functions no-op when typeof window === 'undefined'.
 */

const ACCESS_TOKEN_KEY = "access_token"
const REFRESH_TOKEN_KEY = "refresh_token"
const AUTH_COOKIE_NAME = "auth_token"
const AUTH_COOKIE_DAYS = 7

function isBrowser(): boolean {
  return typeof window !== "undefined"
}

export function getAccessToken(): string | null {
  if (!isBrowser()) return null
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function getRefreshToken(): string | null {
  if (!isBrowser()) return null
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function setTokens(accessToken: string, refreshToken: string): void {
  if (!isBrowser()) return
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
  const expires = new Date()
  expires.setDate(expires.getDate() + AUTH_COOKIE_DAYS)
  document.cookie = `${AUTH_COOKIE_NAME}=true; path=/; expires=${expires.toUTCString()}; SameSite=Lax`
}

export function clearTokens(): void {
  if (!isBrowser()) return
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  document.cookie = `${AUTH_COOKIE_NAME}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`
}

/** JWT payload exp is in seconds. Treat as expired 1 minute before. */
const EXPIRY_BUFFER_MS = 60 * 1000

function decodeJwtPayload(token: string): { exp?: number; personaId?: unknown } | null {
  try {
    const parts = token.split(".")
    if (parts.length !== 3) return null
    // JWT usa base64url: hay que volver a base64 estándar y completar el relleno antes de atob
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/")
    const payload = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")))
    return payload
  } catch {
    return null
  }
}

export function isTokenExpired(token: string | null, now: number = Date.now()): boolean {
  if (!token) return true
  const payload = decodeJwtPayload(token)
  if (!payload || payload.exp == null) return true
  const expMs = payload.exp * 1000
  return now >= expMs - EXPIRY_BUFFER_MS
}

export type SesionGuardada = "sin-sesion" | "vigente" | "renovar"

/**
 * Qué hacer con los tokens guardados al abrir la app (una pestaña nueva o una recarga). El access token dura 15 minutos
 * y la renovación automática corre cada 14 y solo si ya venció, así que se lo puede encontrar vencido con la sesión
 * todavía viva: entonces hay que renovarlo con el refresh token, no cerrar la sesión, que comparten todas las pestañas.
 * Si el refresh token también venció no hay nada que renovar.
 */
export function sesionGuardada(
  accessToken: string | null,
  refreshToken: string | null,
  now: number = Date.now()
): SesionGuardada {
  if (!accessToken) return "sin-sesion"
  if (!isTokenExpired(accessToken, now)) return "vigente"
  return refreshToken && !isTokenExpired(refreshToken, now) ? "renovar" : "sin-sesion"
}

/**
 * Claim `personaId` del token: el id de persona del alumno, con el que el módulo de deuda lo identifica. Solo sirve
 * para saber qué pedir: la autorización la valida el servidor, no este valor. Null si la cuenta no tiene ficha de
 * alumno vinculada o si el token se emitió antes de que Servicio_Autenticacion agregara el claim.
 */
export function getPersonaId(token: string | null): number | null {
  if (!token) return null
  const payload = decodeJwtPayload(token)
  return typeof payload?.personaId === "number" ? payload.personaId : null
}

export function getTokenExpiration(token: string | null): number | null {
  if (!token) return null
  const payload = decodeJwtPayload(token)
  if (!payload || payload.exp == null) return null
  return payload.exp * 1000
}
