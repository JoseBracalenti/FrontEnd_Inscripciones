"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Info, Loader2, Printer } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { AvisoPagoOnline, BotonPagarOnline } from "@/components/pago-online"
import { usePagoOnline } from "@/hooks/use-pago-online"
import { deudaService } from "@/lib/services/deuda.service"
import { ACERCATE_A_TESORERIA, mensajeErrorCodigoBarras } from "@/lib/deuda"
import { estadoCuponInicial, resultadoUrlPago, type EstadoCuponInicial } from "@/lib/cuotas"
import { formatFecha, formatPesos } from "@/lib/utils/formato"
import type { CodigoBarrasCuotaDto } from "@/lib/deuda.types"

const MI_DEUDA = "/estudiante/deuda"

/** El código de barras del cupón: aporta los vencimientos y deja abrir el pago online en el mismo clic. */
type CodigoPago =
  | { tipo: "cargando" }
  | { tipo: "listo"; codigo: CodigoBarrasCuotaDto }
  | { tipo: "error"; mensaje: string; irATesoreria: boolean }

function VerMisCuotas() {
  return (
    <Link href={MI_DEUDA} className="inline-block text-sm font-medium text-primary underline-offset-4 hover:underline print:hidden">
      Ver todas mis cuotas
    </Link>
  )
}

/**
 * Bloque "Pagá el cupón inicial" de la pantalla final del asistente: busca la inscripción recién hecha en el estado de
 * cuenta del alumno y ofrece pagar su primera cuota online (si está habilitado) o con el volante. Si algo falla, la
 * inscripción ya está hecha: solo se avisa que el cupón está en Mi deuda. Al imprimir el comprobante salen el
 * concepto, el importe y los vencimientos, sin los botones ni los avisos.
 *
 * @param inscripcionId iduInscripcionPublic de la matrícula (es el inscripcionId del estado de cuenta)
 */
export function PagoCuponInicial({ inscripcionId }: { inscripcionId: number | null }) {
  /** null mientras se busca */
  const [cupon, setCupon] = useState<EstadoCuponInicial | null>(null)
  const [codigoPago, setCodigoPago] = useState<CodigoPago>({ tipo: "cargando" })
  const { pagos, pagarOnline } = usePagoOnline()

  useEffect(() => {
    let cancelado = false

    async function cargar() {
      let resultado: EstadoCuponInicial
      try {
        const estado = inscripcionId == null ? null : await deudaService.getMiEstadoCuenta()
        resultado = estadoCuponInicial(estado, inscripcionId)
      } catch {
        // El estado de cuenta falló o llegó con una forma inesperada: la inscripción ya está hecha y el cupón se puede
        // pagar desde Mi deuda
        resultado = { tipo: "no-disponible" }
      }
      if (cancelado) return
      setCupon(resultado)
      if (resultado.tipo !== "pagable") return
      // Después del estado de cuenta y no en paralelo, para no renovar la sesión dos veces a la vez
      try {
        const codigo = await deudaService.getCodigoBarras(resultado.nroReferencia)
        if (!cancelado) setCodigoPago({ tipo: "listo", codigo })
      } catch (err) {
        if (!cancelado) setCodigoPago({ tipo: "error", ...mensajeErrorCodigoBarras(err) })
      }
    }

    cargar()
    return () => {
      cancelado = true
    }
  }, [inscripcionId])

  if (cupon === null) {
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-2 py-2 text-sm text-muted-foreground print:hidden"
      >
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        <span>Buscando tu cupón de pago...</span>
      </div>
    )
  }

  if (cupon.tipo === "no-disponible") {
    return (
      <Alert className="print:hidden">
        <Info className="h-4 w-4" />
        <AlertDescription className="text-sm">
          <p>
            No pudimos traer tu cupón de pago. Podés pagarlo desde{" "}
            <Link href={MI_DEUDA} className="font-medium text-primary underline-offset-4 hover:underline">
              Mi deuda
            </Link>
            .
          </p>
        </AlertDescription>
      </Alert>
    )
  }

  const { cuota } = cupon

  if (cupon.tipo === "sin-saldo") {
    return (
      <section className="space-y-2 rounded-lg border p-4">
        <h2 className="font-semibold">Cupón inicial</h2>
        <p className="text-sm">
          {cuota.sinCargo ? "Tu cupón inicial es sin cargo: no tenés que pagarlo." : "Tu cupón inicial ya figura pagado."}
        </p>
        <p className="text-sm text-muted-foreground">{cuota.concepto}</p>
        <VerMisCuotas />
      </section>
    )
  }

  const nroReferencia = cupon.tipo === "pagable" ? cupon.nroReferencia : null
  const codigo = codigoPago.tipo === "listo" ? codigoPago.codigo : null
  // 409 (pagado, sin cargo o pasado el segundo vencimiento) o 404: no hay volante ni pago online, se paga en tesorería
  const soloTesoreria = codigoPago.tipo === "error" && codigoPago.irATesoreria
  const puedePagar = nroReferencia !== null && !soloTesoreria
  // Con el código ya pedido se sabe si hay página de pago. Si no la hay (urlPago null: pago online deshabilitado) no se
  // ofrece "Pagar online" para que falle al tocarlo: se dice por qué, como texto informativo, y queda el volante.
  const urlPago = codigo !== null ? resultadoUrlPago(codigo.urlPago) : null
  const sinPagoOnline = urlPago?.tipo === "error" ? urlPago.mensaje : null
  // Sin botón tampoco va el aviso de un clic hecho mientras se pedía el código
  const pago = nroReferencia !== null && sinPagoOnline === null ? pagos[nroReferencia] : undefined

  return (
    <section className="space-y-4 rounded-lg border p-4">
      <div>
        <h2 className="font-semibold">Pagá el cupón inicial</h2>
        {puedePagar && (
          <p className="text-sm text-muted-foreground print:hidden">
            {sinPagoOnline ?? "Pagalo online o imprimí el volante para pagarlo en las cajas de cobro."}
          </p>
        )}
      </div>

      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium">{cuota.concepto}</p>
          {nroReferencia !== null && <p className="text-xs text-muted-foreground">Ref. {nroReferencia}</p>}
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Importe</p>
          <p className="text-lg font-bold tabular-nums">{formatPesos(cuota.saldoRestante)}</p>
        </div>
      </div>

      {codigo && (
        <dl className="space-y-1 rounded-md bg-muted/40 p-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Primer vencimiento: {formatFecha(codigo.fechaVencimiento1)}</dt>
            <dd className="font-medium tabular-nums">{formatPesos(codigo.importeVencimiento1)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Segundo vencimiento: {formatFecha(codigo.fechaVencimiento2)}</dt>
            <dd className="font-medium tabular-nums">{formatPesos(codigo.importeVencimiento2)}</dd>
          </div>
        </dl>
      )}

      {cupon.tipo === "en-tesoreria" ? (
        <p className="text-sm">
          Este cupón no se puede pagar online ni con volante. <strong>{ACERCATE_A_TESORERIA}</strong>
        </p>
      ) : soloTesoreria ? (
        <p className="text-sm text-destructive" role="alert">
          {codigoPago.mensaje} <strong>{ACERCATE_A_TESORERIA}</strong>
        </p>
      ) : (
        nroReferencia !== null && (
          <div className="space-y-2 print:hidden">
            <div className="flex flex-wrap gap-2">
              {/* Mientras se pide el código, deshabilitado: así no se pide otro en paralelo (dos renovaciones de sesión a la
                  vez) ni aparece un instante el aviso de "no habilitado" antes de saber si hay página de pago */}
              {sinPagoOnline === null && (
                <BotonPagarOnline
                  pago={pago}
                  disabled={codigoPago.tipo === "cargando"}
                  onClick={() => pagarOnline(nroReferencia, codigo)}
                />
              )}
              <Button variant="outline" asChild>
                <Link href={`${MI_DEUDA}/volante/${nroReferencia}`} target="_blank" rel="noopener">
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  Imprimir volante
                  <span className="sr-only"> (se abre en otra pestaña)</span>
                </Link>
              </Button>
            </div>
            {pago?.tipo === "abierto" && (
              <p className="text-sm text-muted-foreground">
                <AvisoPagoOnline pago={pago} />
              </p>
            )}
            {pago?.tipo === "error" && (
              <p className="text-sm text-destructive" role="alert">
                <AvisoPagoOnline pago={pago} />
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              El volante se abre en otra pestaña, listo para imprimir o guardar como PDF.
            </p>
          </div>
        )
      )}

      <VerMisCuotas />
    </section>
  )
}
