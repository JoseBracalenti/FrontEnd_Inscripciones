import { useCallback, useRef, useState } from "react"
import { deudaService } from "@/lib/services/deuda.service"
import { mensajeErrorCodigoBarras } from "@/lib/deuda"
import { resultadoUrlPago, type EstadoPagoOnline } from "@/lib/cuotas"
import type { CodigoBarrasCuotaDto } from "@/lib/deuda.types"

/**
 * Después de un "Pagar online", los clics en la misma cuota se ignoran durante este tiempo: un doble clic no abre dos
 * pestañas de pago. Pasado ese momento se puede volver a abrir (por ejemplo, si el alumno cerró la pestaña).
 */
const ESPERA_ENTRE_CLICS_MS = 1500

/**
 * "Pagar online" de una cuota, compartido por Mi deuda y el final del asistente de inscripción: pide el código de
 * barras y abre la página de PlusPagos (urlPago) en una pestaña nueva, o deja el motivo por el que no se puede.
 * El resultado queda por número de referencia, para mostrarlo junto a la cuota con {@link AvisoPagoOnline}.
 */
export function usePagoOnline() {
  const [pagos, setPagos] = useState<Record<number, EstadoPagoOnline>>({})
  /**
   * Cuotas con un "Pagar online" en curso o recién resuelto. Es un ref y no estado: el segundo clic de un doble clic
   * llega antes de que React vuelva a dibujar el botón deshabilitado.
   */
  const enCurso = useRef(new Set<number>())

  /**
   * Con `codigo` (ya pedido por la pantalla) la pestaña se abre en el mismo clic, sin esperar la red: el navegador no
   * la bloquea. Sin él se pide ahora; como la pestaña se abre después de esperar, el aviso deja un enlace por si el
   * navegador la bloqueó.
   */
  const pagarOnline = useCallback(async (nroReferencia: number, codigo?: CodigoBarrasCuotaDto | null) => {
    if (enCurso.current.has(nroReferencia)) return
    enCurso.current.add(nroReferencia)
    try {
      let estado: EstadoPagoOnline
      if (codigo) {
        estado = resultadoUrlPago(codigo.urlPago)
      } else {
        setPagos((prev) => ({ ...prev, [nroReferencia]: { tipo: "cargando" } }))
        try {
          estado = resultadoUrlPago((await deudaService.getCodigoBarras(nroReferencia)).urlPago)
        } catch (err) {
          estado = { tipo: "error", ...mensajeErrorCodigoBarras(err) }
        }
      }
      if (estado.tipo === "abierto") window.open(estado.url, "_blank", "noopener,noreferrer")
      setPagos((prev) => ({ ...prev, [nroReferencia]: estado }))
    } finally {
      setTimeout(() => enCurso.current.delete(nroReferencia), ESPERA_ENTRE_CLICS_MS)
    }
  }, [])

  return { pagos, pagarOnline }
}
