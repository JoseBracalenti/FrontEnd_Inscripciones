"use client"

import { Fragment, useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyMedia } from "@/components/ui/empty"
import { CreditCard, Loader2, Printer, Wallet } from "lucide-react"
import { ApiError } from "@/lib/api-client"
import { deudaService } from "@/lib/services/deuda.service"
import {
  ACERCATE_A_TESORERIA,
  esCuotaPagable,
  esUrlPagoValida,
  estadoCuota,
  mensajeErrorCodigoBarras,
} from "@/lib/deuda"
import { formatFecha, formatPesos } from "@/lib/utils/formato"
import type { EstadoCuentaResponse } from "@/lib/deuda.types"

/** Lo que pasó al tocar "Pagar online" en una cuota, por número de referencia. */
type EstadoPago =
  | { tipo: "cargando" }
  | { tipo: "abierto"; url: string }
  | { tipo: "error"; mensaje: string; irATesoreria: boolean }

function mensajeDeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) return "No tenés permiso para ver esta información."
    if (error.status === 404) return "No encontramos tu ficha de alumno. Acercate a secretaría para que la revisen."
  }
  return error instanceof Error ? error.message : "No pudimos cargar tu deuda. Intentá de nuevo en unos minutos."
}

export default function EstudianteDeudaPage() {
  const [data, setData] = useState<EstadoCuentaResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sinFicha, setSinFicha] = useState(false)
  const [pagos, setPagos] = useState<Record<number, EstadoPago>>({})

  useEffect(() => {
    let cancelado = false
    deudaService
      .getMiEstadoCuenta()
      .then((estado) => {
        if (cancelado) return
        if (estado === null) setSinFicha(true)
        else setData(estado)
      })
      .catch((err) => {
        if (!cancelado) setError(mensajeDeError(err))
      })
      .finally(() => {
        if (!cancelado) setLoading(false)
      })
    return () => {
      cancelado = true
    }
  }, [])

  const pagarOnline = async (nroReferencia: number) => {
    setPagos((prev) => ({ ...prev, [nroReferencia]: { tipo: "cargando" } }))
    let estado: EstadoPago
    try {
      const codigo = await deudaService.getCodigoBarras(nroReferencia)
      if (esUrlPagoValida(codigo.urlPago)) {
        window.open(codigo.urlPago, "_blank", "noopener,noreferrer")
        estado = { tipo: "abierto", url: codigo.urlPago }
      } else if (codigo.urlPago == null) {
        // El backend no arma la URL mientras el pago online esté deshabilitado
        // (deuda.pagos.pluspagos.habilitado=false hasta que la municipalidad lo confirme).
        estado = {
          tipo: "error",
          mensaje: "El pago online todavía no está habilitado. Podés pagar con el volante en las cajas de cobro.",
          irATesoreria: false,
        }
      } else {
        estado = {
          tipo: "error",
          mensaje: "No pudimos obtener la página de pago online. Podés pagar con el volante.",
          irATesoreria: false,
        }
      }
    } catch (err) {
      estado = { tipo: "error", ...mensajeErrorCodigoBarras(err) }
    }
    setPagos((prev) => ({ ...prev, [nroReferencia]: estado }))
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Mi deuda</h1>
        <p className="text-muted-foreground">Tus cuotas, vencimientos y saldos al día de hoy</p>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Cargando tu deuda...</span>
        </div>
      ) : sinFicha ? (
        <Card>
          <Empty className="py-12">
            <EmptyMedia variant="icon">
              <Wallet className="h-6 w-6" />
            </EmptyMedia>
            <EmptyHeader>
              <EmptyTitle>Tu cuenta todavía no está vinculada a una ficha de alumno</EmptyTitle>
              <EmptyDescription>
                Por eso no podemos mostrarte tu deuda. Acercate a secretaría para que la vinculen.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      ) : data ? (
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-2">
              <h2 className="text-lg font-semibold">Resumen</h2>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-md border bg-muted/40 p-4">
                  <p className="text-sm text-muted-foreground">Deuda vencida</p>
                  <p className="text-2xl font-bold text-destructive">
                    {formatPesos(data.resumenGlobal.totalDeudaVencida)}
                  </p>
                </div>
                <div className="rounded-md border bg-muted/40 p-4">
                  <p className="text-sm text-muted-foreground">Deuda pendiente</p>
                  <p className="text-2xl font-bold text-foreground">
                    {formatPesos(data.resumenGlobal.totalDeudaPendiente)}
                  </p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">Consultado el {formatFecha(data.fechaConsulta)}</p>
            </CardContent>
          </Card>

          {data.inscripciones.length === 0 ? (
            <Card>
              <Empty className="py-12">
                <EmptyMedia variant="icon">
                  <Wallet className="h-6 w-6" />
                </EmptyMedia>
                <EmptyHeader>
                  <EmptyTitle>Todavía no tenés cuotas generadas</EmptyTitle>
                  <EmptyDescription>
                    Las cuotas aparecen acá cuando el Liceo las genera para tu inscripción.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            </Card>
          ) : (
            data.inscripciones.map((insc) => (
              <Card key={insc.inscripcionId}>
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{insc.cursoNombre}</span>
                    {insc.cicloLectivo != null && (
                      <Badge variant="secondary">Ciclo lectivo {insc.cicloLectivo}</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Período</TableHead>
                        <TableHead>Vencimiento</TableHead>
                        <TableHead className="text-right">Importe</TableHead>
                        <TableHead className="text-right">Saldo</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead className="text-right">
                          <span className="sr-only">Pagar</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {insc.cuotas.map((cuota) => {
                        const estado = estadoCuota(cuota)
                        const nroReferencia = cuota.nroReferencia
                        const pago = nroReferencia != null ? pagos[nroReferencia] : undefined
                        return (
                          <Fragment key={cuota.cuotaId}>
                            <TableRow className={pago && pago.tipo !== "cargando" ? "border-b-0" : undefined}>
                              <TableCell>
                                <div className="font-medium">{cuota.concepto}</div>
                                {nroReferencia != null && (
                                  <div className="text-xs text-muted-foreground">Ref. {nroReferencia}</div>
                                )}
                              </TableCell>
                              <TableCell>
                                <div>{formatFecha(cuota.fechaVencimiento1)}</div>
                                {cuota.fechaVencimiento2 && (
                                  <div className="text-xs text-muted-foreground">
                                    2.º vto. {formatFecha(cuota.fechaVencimiento2)}
                                  </div>
                                )}
                              </TableCell>
                              <TableCell className="text-right tabular-nums">{formatPesos(cuota.montoBase)}</TableCell>
                              <TableCell className="text-right font-semibold tabular-nums">
                                {formatPesos(cuota.saldoRestante)}
                              </TableCell>
                              <TableCell>
                                <Badge variant={estado.variant}>{estado.label}</Badge>
                              </TableCell>
                              <TableCell className="text-right">
                                {nroReferencia != null && esCuotaPagable(cuota) && (
                                  <div className="flex justify-end gap-2">
                                    <Button
                                      size="sm"
                                      onClick={() => pagarOnline(nroReferencia)}
                                      disabled={pago?.tipo === "cargando"}
                                    >
                                      {pago?.tipo === "cargando" ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                      ) : (
                                        <CreditCard className="h-4 w-4" />
                                      )}
                                      Pagar online
                                    </Button>
                                    <Button size="sm" variant="outline" asChild>
                                      <Link href={`/estudiante/deuda/volante/${nroReferencia}`}>
                                        <Printer className="h-4 w-4" />
                                        Volante
                                      </Link>
                                    </Button>
                                  </div>
                                )}
                              </TableCell>
                            </TableRow>
                            {pago?.tipo === "abierto" && (
                              <TableRow className="hover:bg-transparent">
                                <TableCell colSpan={6} className="pt-0 text-right text-sm text-muted-foreground whitespace-normal">
                                  Abrimos la página de pago en una pestaña nueva. ¿No se abrió?{" "}
                                  <a
                                    href={pago.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-medium text-primary underline-offset-4 hover:underline"
                                  >
                                    Ir a la página de pago
                                  </a>
                                </TableCell>
                              </TableRow>
                            )}
                            {pago?.tipo === "error" && (
                              <TableRow className="hover:bg-transparent">
                                <TableCell colSpan={6} className="pt-0 text-right text-sm text-destructive whitespace-normal" role="alert">
                                  {pago.mensaje}
                                  {pago.irATesoreria && <strong className="ml-1">{ACERCATE_A_TESORERIA}</strong>}
                                </TableCell>
                              </TableRow>
                            )}
                          </Fragment>
                        )
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ))
          )}

          {data.inscripciones.length > 0 && (
            <div className="space-y-1 rounded-md border bg-muted/40 p-4 text-sm text-muted-foreground">
              <p className="font-medium text-foreground">¿Qué significa cada estado?</p>
              <p>
                <strong>A vencer:</strong> todavía no pasó el primer vencimiento.
              </p>
              <p>
                <strong>En mora:</strong> pasó el primer vencimiento, pero todavía no el segundo.
              </p>
              <p>
                <strong>Vencida:</strong> pasó el segundo vencimiento. Ya no se puede pagar online ni con el
                volante: acercate a tesorería del Liceo.
              </p>
              <p>
                <strong>Pagada / Sin cargo:</strong> no tiene saldo pendiente.
              </p>
              <p className="pt-1">
                Un pago hecho online o con el volante puede no verse acá enseguida: aparece cuando tesorería lo
                registra. Ante cualquier diferencia con lo que ves acá, consultá en tesorería.
              </p>
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}
