/**
 * Reglas de pago de las cuotas del alumno que comparten "Mi deuda" y el final del asistente de inscripción: qué cuota
 * se puede pagar, qué hacer con la URL de pago que devuelve el backend y cuál es el cupón inicial de una inscripción.
 *
 * Sin dependencias ni alias de importación (los tipos se borran al ejecutar): lo corre también `npm test` con Node.
 */
import type { CuotaEstadoCuentaDto, EstadoCuentaResponse } from "@/lib/deuda.types"

/**
 * Cuota impaga con número de referencia: se le ofrece pagar online y el volante. Si ya pasó el segundo vencimiento el
 * backend responde 409 y se le indica ir a tesorería; no se filtra acá para no repetir su regla de fechas.
 */
export function esCuotaPagable(cuota: CuotaEstadoCuentaDto): boolean {
  return !cuota.sinCargo && cuota.estado !== "PAGADA" && cuota.saldoRestante > 0 && cuota.nroReferencia != null
}

/** Solo se abre una página de pago https: la URL viene del backend, pero no se abre cualquier esquema. */
export function esUrlPagoValida(url: string | null | undefined): url is string {
  return typeof url === "string" && url.startsWith("https://")
}

/** Lo que pasó al tocar "Pagar online" en una cuota. */
export type EstadoPagoOnline =
  | { tipo: "cargando" }
  | { tipo: "abierto"; url: string }
  | { tipo: "error"; mensaje: string; irATesoreria: boolean }

/** El backend no arma la URL mientras el pago online esté deshabilitado (deuda.pagos.pluspagos.habilitado=false). */
export const PAGO_ONLINE_NO_HABILITADO =
  "El pago online todavía no está habilitado. Podés pagar con el volante en las cajas de cobro."

/** Qué hacer con la urlPago del código de barras: abrir la página de PlusPagos o avisar por qué no se puede. */
export function resultadoUrlPago(urlPago: string | null | undefined): EstadoPagoOnline {
  if (esUrlPagoValida(urlPago)) return { tipo: "abierto", url: urlPago }
  if (urlPago == null) return { tipo: "error", mensaje: PAGO_ONLINE_NO_HABILITADO, irATesoreria: false }
  return {
    tipo: "error",
    mensaje: "No pudimos obtener la página de pago online. Podés pagar con el volante.",
    irATesoreria: false,
  }
}

/** Compara dos valores que pueden faltar: los que faltan van al final. */
function compararConNulosAlFinal<T extends number | string>(a: T | null, b: T | null): number {
  if (a == null && b == null) return 0
  if (a == null) return 1
  if (b == null) return -1
  return a < b ? -1 : a > b ? 1 : 0
}

/**
 * Orden de las cuotas de una inscripción: por número de cuota; si falta o empata, por primer vencimiento ("aaaa-mm-dd",
 * se compara como texto); y por último por cuotaId, que crece con el alta. El backend ya las manda por número, pero no
 * se depende de eso.
 */
export function compararCuotas(a: CuotaEstadoCuentaDto, b: CuotaEstadoCuentaDto): number {
  return (
    compararConNulosAlFinal(a.numeroCuota, b.numeroCuota) ||
    compararConNulosAlFinal(a.fechaVencimiento1, b.fechaVencimiento1) ||
    a.cuotaId - b.cuotaId
  )
}

/**
 * Cupón inicial de una inscripción: su primera cuota según {@link compararCuotas} (en contado, la única; en cuotas, la
 * 1 de 10). Es la que confirma la inscripción (ADR-001, P-01: "la cuota 1 PAGADA confirma"), así que no se saltea
 * aunque no sea pagable: si se ofreciera la siguiente, el alumno pagaría una cuota que no confirma nada.
 */
export function cuponInicial(cuotas: CuotaEstadoCuentaDto[] | null | undefined): CuotaEstadoCuentaDto | null {
  if (cuotas == null || cuotas.length === 0) return null
  return [...cuotas].sort(compararCuotas)[0]
}

/** La cuota ya no debe nada: pagada, sin cargo o sin saldo. */
function cuotaSinSaldo(cuota: CuotaEstadoCuentaDto): boolean {
  return cuota.sinCargo || cuota.estado === "PAGADA" || cuota.saldoRestante <= 0
}

/** Qué se le muestra al alumno sobre el cupón inicial de la inscripción que acaba de hacer. */
export type EstadoCuponInicial =
  /** El estado de cuenta no llegó o todavía no trae la inscripción (o sus cuotas): que lo busque en Mi deuda. */
  | { tipo: "no-disponible" }
  /** Impago y con número de referencia: puede pagarlo online o con el volante. */
  | { tipo: "pagable"; cuota: CuotaEstadoCuentaDto; nroReferencia: number }
  /** Sin cargo o ya pagado: no hay nada que pagar del cupón inicial. */
  | { tipo: "sin-saldo"; cuota: CuotaEstadoCuentaDto }
  /** Impago pero sin número de referencia: no hay código de barras, se paga en tesorería. */
  | { tipo: "en-tesoreria"; cuota: CuotaEstadoCuentaDto }

/**
 * Busca en el estado de cuenta la inscripción recién hecha (inscripcionId del estado de cuenta = iduInscripcionPublic
 * de la matrícula) y dice qué hacer con su cupón inicial. Sin estado (cuenta sin ficha de alumno) o sin inscripción
 * (la matrícula no devolvió el id) no hay con qué buscarlo; si el estado de cuenta llega sin la lista de
 * inscripciones, se toma como vacía.
 *
 * Regla única del cupón inicial (la misma en los dos frontends): si ya no debe (pagado, sin cargo o sin saldo) no hay
 * nada que pagar y no se ofrece la cuota siguiente; si debe pero no tiene número de referencia, se paga en tesorería.
 */
export function estadoCuponInicial(
  estado: EstadoCuentaResponse | null | undefined,
  inscripcionId: number | null | undefined
): EstadoCuponInicial {
  if (estado == null || inscripcionId == null) return { tipo: "no-disponible" }
  const inscripcion = (estado.inscripciones ?? []).find((i) => i.inscripcionId === inscripcionId)
  const cuota = cuponInicial(inscripcion?.cuotas)
  if (cuota === null) return { tipo: "no-disponible" }
  if (cuotaSinSaldo(cuota)) return { tipo: "sin-saldo", cuota }
  if (esCuotaPagable(cuota) && cuota.nroReferencia != null) {
    return { tipo: "pagable", cuota, nroReferencia: cuota.nroReferencia }
  }
  return { tipo: "en-tesoreria", cuota }
}
