import type { ComponentProps } from "react"
import { CreditCard, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ACERCATE_A_TESORERIA } from "@/lib/deuda"
import type { EstadoPagoOnline } from "@/lib/cuotas"

/** Botón "Pagar online" de una cuota: se deshabilita y muestra la espera mientras se pide el código de pago. */
export function BotonPagarOnline({
  pago,
  ...props
}: { pago: EstadoPagoOnline | undefined } & Omit<ComponentProps<typeof Button>, "children">) {
  const cargando = pago?.tipo === "cargando"
  return (
    <Button {...props} disabled={props.disabled || cargando}>
      {cargando ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
      Pagar online
    </Button>
  )
}

/**
 * Texto de lo que pasó al tocar "Pagar online" (de {@link usePagoOnline}). Solo el contenido: el color y el contenedor
 * los pone cada pantalla (texto atenuado si se abrió la página, en rojo y con role="alert" si hubo error).
 */
export function AvisoPagoOnline({ pago }: { pago: EstadoPagoOnline | undefined }) {
  if (pago?.tipo === "abierto") {
    return (
      <>
        Abrimos la página de pago en una pestaña nueva. ¿No se abrió?{" "}
        <a
          href={pago.url}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Ir a la página de pago
        </a>
      </>
    )
  }
  if (pago?.tipo === "error") {
    return (
      <>
        {pago.mensaje}
        {pago.irATesoreria && <strong className="ml-1">{ACERCATE_A_TESORERIA}</strong>}
      </>
    )
  }
  return null
}
