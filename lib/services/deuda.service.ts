import { apiClient } from "@/lib/api-client"
import { authService } from "@/lib/services/auth.service"
import * as tokenStorage from "@/lib/utils/token-storage"
import type { CodigoBarrasCuotaDto, EstadoCuentaResponse } from "@/lib/deuda.types"

const PREFIX = "/api/v1/deudas/cuotas"

/**
 * Id de persona del alumno logueado, tomado del claim `personaId` del token. Los tokens emitidos antes de que
 * Servicio_Autenticacion emitiera el claim no lo traen: en ese caso se renueva la sesión una vez, porque el access
 * token nuevo se arma desde la base y ya lo incluye.
 */
async function resolverPersonaId(): Promise<number | null> {
  const actual = tokenStorage.getPersonaId(tokenStorage.getAccessToken())
  if (actual !== null) return actual

  const refreshToken = tokenStorage.getRefreshToken()
  if (!refreshToken) return null
  await authService.refreshToken(refreshToken)
  return tokenStorage.getPersonaId(tokenStorage.getAccessToken())
}

export const deudaService = {
  /**
   * GET /api/v1/deudas/cuotas/estado/{personaId} del alumno logueado: el ALUMNO solo puede pedir el suyo.
   * Null si la cuenta todavía no está vinculada a una ficha de alumno (el token no trae personaId).
   */
  async getMiEstadoCuenta(): Promise<EstadoCuentaResponse | null> {
    const personaId = await resolverPersonaId()
    if (personaId === null) return null
    return apiClient.get<EstadoCuentaResponse>(`${PREFIX}/estado/${personaId}`)
  },

  /**
   * GET /api/v1/deudas/cuotas/{nroReferencia}/codigo-barras
   * 403 si la cuota no es del alumno, 404 si no existe, 409 con {mensaje} si no se puede cobrar con código de barras
   * (pagada, sin cargo, sin vencimiento o pasado el segundo vencimiento).
   */
  async getCodigoBarras(nroReferencia: number): Promise<CodigoBarrasCuotaDto> {
    return apiClient.get<CodigoBarrasCuotaDto>(`${PREFIX}/${nroReferencia}/codigo-barras`)
  },
}
