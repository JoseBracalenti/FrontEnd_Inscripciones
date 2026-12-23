"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ChevronLeft, Loader2, Printer } from "lucide-react"
import { CodigoBarrasItf } from "@/components/codigo-barras-itf"
import { useUserAuth } from "@/contexts/user-auth-context"
import { deudaService } from "@/lib/services/deuda.service"
import { ACERCATE_A_TESORERIA, mensajeErrorCodigoBarras } from "@/lib/deuda"
import { formatFecha, formatFechaHoy, formatPesos } from "@/lib/utils/formato"
import type {
  CodigoBarrasCuotaDto,
  CuotaEstadoCuentaDto,
  EstadoCuentaResponse,
  InscripcionDeudaDto,
} from "@/lib/deuda.types"

/** Hoja A4 con márgenes de 12 mm: el volante ocupa 186 mm de ancho. */
const ESTILO_IMPRESION = "@page { size: A4; margin: 12mm; }"

function buscarCuota(
  estado: EstadoCuentaResponse | null,
  nroReferencia: number
): { cuota: CuotaEstadoCuentaDto; inscripcion: InscripcionDeudaDto } | null {
  for (const inscripcion of estado?.inscripciones ?? []) {
    const cuota = inscripcion.cuotas.find((c) => c.nroReferencia === nroReferencia)
    if (cuota) return { cuota, inscripcion }
  }
  return null
}

export default function VolantePagoPage() {
  const params = useParams()
  const nroReferencia =
    typeof params.nroReferencia === "string" && /^\d+$/.test(params.nroReferencia)
      ? Number(params.nroReferencia)
      : null
  const { user } = useUserAuth()
  const [codigo, setCodigo] = useState<CodigoBarrasCuotaDto | null>(null)
  const [detalle, setDetalle] = useState<ReturnType<typeof buscarCuota>>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<{ mensaje: string; irATesoreria: boolean } | null>(null)

  useEffect(() => {
    if (nroReferencia === null) {
      setError({ mensaje: "El número de referencia de la cuota no es válido.", irATesoreria: false })
      setLoading(false)
      return
    }
    let cancelado = false

    async function cargar(nro: number) {
      try {
        const codigoBarras = await deudaService.getCodigoBarras(nro)
        if (!/^(\d\d)+$/.test(codigoBarras.codigoBarras)) {
          if (!cancelado) {
            setError({ mensaje: "El código de barras de esta cuota no es válido.", irATesoreria: true })
          }
          return
        }
        // El estado de cuenta solo aporta el concepto y el curso: si falla, el volante sale igual.
        // Se pide después del código y no en paralelo, para no renovar la sesión dos veces a la vez.
        const estado = await deudaService.getMiEstadoCuenta().catch(() => null)
        if (cancelado) return
        setCodigo(codigoBarras)
        setDetalle(buscarCuota(estado, nro))
      } catch (err) {
        if (!cancelado) setError(mensajeErrorCodigoBarras(err))
      } finally {
        if (!cancelado) setLoading(false)
      }
    }

    cargar(nroReferencia)
    return () => {
      cancelado = true
    }
  }, [nroReferencia])

  const nombreAlumno = [user?.apellido, user?.nombre].filter(Boolean).join(", ")

  return (
    <div className="space-y-4">
      <style>{ESTILO_IMPRESION}</style>

      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/estudiante/deuda">
            <ChevronLeft className="h-4 w-4" />
            Volver a Mi deuda
          </Link>
        </Button>
        {codigo && (
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Imprimir
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Preparando el volante...</span>
        </div>
      ) : error ? (
        <Card>
          <CardContent className="space-y-1 py-6 text-sm" role="alert">
            <p className="text-destructive">{error.mensaje}</p>
            {error.irATesoreria && <p className="font-medium">{ACERCATE_A_TESORERIA}</p>}
          </CardContent>
        </Card>
      ) : codigo ? (
        <>
          <article className="mx-auto w-full max-w-[186mm] rounded-md border border-neutral-300 bg-white p-6 text-neutral-900 shadow-sm sm:p-8 print:max-w-none print:rounded-none print:border-neutral-500 print:shadow-none">
            <header className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-300 pb-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-neutral-600">
                  Liceo Municipal de Santo Tomé
                </p>
                <h1 className="text-xl font-semibold">Volante de pago</h1>
              </div>
              <dl className="text-sm sm:text-right">
                <div>
                  <dt className="inline text-neutral-600">Nro. de referencia: </dt>
                  <dd className="inline font-semibold">{codigo.nroReferencia}</dd>
                </div>
                <div>
                  <dt className="inline text-neutral-600">Emitido el </dt>
                  <dd className="inline">{formatFechaHoy()}</dd>
                </div>
              </dl>
            </header>

            <section className="grid gap-4 border-b border-neutral-300 py-4 sm:grid-cols-2 print:grid-cols-2">
              <div>
                <h2 className="text-xs font-medium uppercase tracking-wide text-neutral-600">Alumno</h2>
                <p className="font-medium">{nombreAlumno || "—"}</p>
                {user?.dni && <p className="text-sm">DNI {user.dni}</p>}
              </div>
              <div>
                <h2 className="text-xs font-medium uppercase tracking-wide text-neutral-600">Cuota</h2>
                <p className="font-medium">{detalle?.cuota.concepto ?? `Cuota con referencia ${codigo.nroReferencia}`}</p>
                {detalle && (
                  <p className="text-sm">
                    {detalle.inscripcion.cursoNombre}
                    {detalle.inscripcion.cicloLectivo != null && ` · Ciclo lectivo ${detalle.inscripcion.cicloLectivo}`}
                  </p>
                )}
              </div>
            </section>

            <section className="border-b border-neutral-300 py-4">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-neutral-300 text-left text-xs uppercase tracking-wide text-neutral-600">
                    <th className="py-2 font-medium">Vencimiento</th>
                    <th className="py-2 font-medium">Fecha</th>
                    <th className="py-2 text-right font-medium">Importe a pagar</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-neutral-200">
                    <td className="py-2">Primer vencimiento</td>
                    <td className="py-2">{formatFecha(codigo.fechaVencimiento1)}</td>
                    <td className="py-2 text-right font-semibold tabular-nums">
                      {formatPesos(codigo.importeVencimiento1)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2">Segundo vencimiento</td>
                    <td className="py-2">{formatFecha(codigo.fechaVencimiento2)}</td>
                    <td className="py-2 text-right font-semibold tabular-nums">
                      {formatPesos(codigo.importeVencimiento2)}
                    </td>
                  </tr>
                </tbody>
              </table>
              <p className="mt-3 text-xs text-neutral-600">
                Hasta el primer vencimiento se paga el primer importe; después, y hasta el segundo vencimiento, el
                segundo. Pasado el segundo vencimiento este volante ya no se puede pagar: acercate a tesorería del
                Liceo.
              </p>
            </section>

            <section className="pt-6">
              <CodigoBarrasItf digitos={codigo.codigoBarras} />
            </section>
          </article>

          <p className="text-center text-xs text-muted-foreground print:hidden">
            Para guardar una copia, elegí «Guardar como PDF» en la ventana de impresión.
          </p>
        </>
      ) : null}
    </div>
  )
}
