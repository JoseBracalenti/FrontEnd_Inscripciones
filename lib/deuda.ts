import { ApiError } from "@/lib/api-client"
import type { CuotaEstadoCuentaDto, EstadoCuota } from "@/lib/deuda.types"

/** Lo que se le dice al alumno cuando la cuota no se puede pagar online ni con el volante. */
export const ACERCATE_A_TESORERIA = "Acercate a tesorería del Liceo."

type VarianteBadge = "default" | "secondary" | "destructive" | "outline"

/** Etiqueta y variante de badge de cada estado de cuota (mismos textos que el panel de tesorería). */
const ESTADO_CUOTA: Record<EstadoCuota, { label: string; variant: VarianteBadge }> = {
  PAGADA: { label: "Pagada", variant: "secondary" },
  A_VENCER: { label: "A vencer", variant: "outline" },
  EN_MORA: { label: "En mora", variant: "destructive" },
  VENCIDA: { label: "Vencida", variant: "destructive" },
}

export function estadoCuota(cuota: CuotaEstadoCuentaDto): { label: string; variant: VarianteBadge } {
  if (cuota.sinCargo) return { label: "Sin cargo", variant: "secondary" }
  return ESTADO_CUOTA[cuota.estado] ?? { label: cuota.estado, variant: "outline" }
}

/**
 * Cuota impaga con número de referencia: se le ofrece pagar online y el volante. Si ya pasó el segundo vencimiento el
 * backend responde 409 y se le indica ir a tesorería; no se filtra acá para no repetir su regla de fechas.
 */
export function esCuotaPagable(cuota: CuotaEstadoCuentaDto): boolean {
  return !cuota.sinCargo && cuota.estado !== "PAGADA" && cuota.saldoRestante > 0 && cuota.nroReferencia != null
}

/** Error al pedir el código de barras de una cuota, en palabras para el alumno. */
export function mensajeErrorCodigoBarras(error: unknown): { mensaje: string; irATesoreria: boolean } {
  if (error instanceof ApiError) {
    // 409: pagada, sin cargo, sin vencimiento o pasado el segundo vencimiento; el mensaje del backend dice cuál
    if (error.status === 409) return { mensaje: conPunto(error.message), irATesoreria: true }
    if (error.status === 404) return { mensaje: "No encontramos esta cuota.", irATesoreria: true }
    if (error.status === 403) return { mensaje: "No tenés permiso para ver esta cuota.", irATesoreria: false }
  }
  return {
    mensaje: error instanceof Error ? error.message : "No pudimos obtener el código de pago. Intentá de nuevo en unos minutos.",
    irATesoreria: false,
  }
}

/** Solo se abre una página de pago https: la URL viene del backend, pero no se abre cualquier esquema. */
export function esUrlPagoValida(url: string | null | undefined): url is string {
  return typeof url === "string" && url.startsWith("https://")
}

function conPunto(texto: string): string {
  return /[.!?]$/.test(texto.trim()) ? texto.trim() : `${texto.trim()}.`
}
