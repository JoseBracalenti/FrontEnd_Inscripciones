/**
 * DTOs de Servicio_GestionDeuda que usa "Mi deuda" (revisados contra origin/testing y la rama PUF-47).
 * Las fechas llegan como "aaaa-mm-dd" (LocalDate) y los importes como número (BigDecimal).
 */

/** EstadoCuotaEnum: lo calcula EstadoCuentaService.determinarEstado; una cuota sin cargo viene como PAGADA. */
export type EstadoCuota = "PAGADA" | "A_VENCER" | "EN_MORA" | "VENCIDA"

/** DetalleCuotaDTO: una fila del estado de cuenta. */
export interface CuotaEstadoCuentaDto {
  cuotaId: number
  numeroCuota: number | null
  nroReferencia: number | null
  /** "Cuota 3/10 - Matrícula 2027" */
  concepto: string
  fechaVencimiento1: string | null
  /** Primer vencimiento + 15 días */
  fechaVencimiento2: string | null
  montoBase: number
  /** Por ahora siempre 0 */
  recargoCalculado: number
  montoPagado: number
  saldoRestante: number
  estado: EstadoCuota
  sinCargo: boolean
}

/** InscripcionDeudaDTO: cuotas agrupadas por inscripción. */
export interface InscripcionDeudaDto {
  inscripcionId: number
  cicloLectivo: number | null
  cursoNombre: string
  cuotas: CuotaEstadoCuentaDto[]
}

/** EstadoCuentaDTO: GET /api/v1/deudas/cuotas/estado/{personaId} */
export interface EstadoCuentaResponse {
  alumnoId: number
  /** LocalDateTime, "aaaa-mm-ddThh:mm:ss" */
  fechaConsulta: string
  resumenGlobal: {
    totalDeudaVencida: number
    totalDeudaPendiente: number
  }
  inscripciones: InscripcionDeudaDto[]
}

/**
 * CodigoBarrasCuotaDTO: GET /api/v1/deudas/cuotas/{nroReferencia}/codigo-barras (PUF-47).
 * Los vencimientos e importes son exactamente los que van codificados en el código de barras.
 */
export interface CodigoBarrasCuotaDto {
  nroReferencia: number
  /** 54 dígitos, el último es el verificador */
  codigoBarras: string
  /** Hasta esta fecha inclusive se cobra importeVencimiento1 */
  fechaVencimiento1: string
  importeVencimiento1: number
  /** Después del primer vencimiento y hasta esta fecha inclusive se cobra importeVencimiento2; después no se cobra */
  fechaVencimiento2: string
  importeVencimiento2: number
  /** Página de pago de PlusPagos con el código de barras */
  urlPago?: string | null
}
