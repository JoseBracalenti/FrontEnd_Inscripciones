/**
 * Fecha "aaaa-mm-dd" (o "aaaa-mm-ddThh:mm:ss") como dd/mm/aaaa, tal cual la mandó el backend.
 *
 * Se arma a mano y no con `new Date(fecha)`: una fecha ISO sin hora se interpreta como medianoche UTC, que en
 * Argentina (UTC-3) cae el día anterior. En un vencimiento eso es mostrarle al alumno el día equivocado.
 */
export function formatFecha(fecha: string | null | undefined): string {
  if (!fecha) return "—"
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(fecha)
  if (!match) return fecha
  const [, anio, mes, dia] = match
  return `${dia}/${mes}/${anio}`
}

/** Fecha de hoy en el calendario del navegador, como dd/mm/aaaa. */
export function formatFechaHoy(): string {
  const hoy = new Date()
  const dia = String(hoy.getDate()).padStart(2, "0")
  const mes = String(hoy.getMonth() + 1).padStart(2, "0")
  return `${dia}/${mes}/${hoy.getFullYear()}`
}

const pesos = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Lista en castellano: "DNI", "DNI y teléfono", "nombre, DNI y teléfono". */
export function enumerar(items: string[]): string {
  if (items.length <= 1) return items.join("")
  return `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`
}

/** Importe en pesos con separador de miles y 2 decimales: "$ 25.750,00". */
export function formatPesos(monto: number | null | undefined): string {
  if (monto == null || Number.isNaN(monto)) return "—"
  return pesos.format(monto)
}
