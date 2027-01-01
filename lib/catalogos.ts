/**
 * Listas de la ficha que publica GET /api/v1/inscripciones/catalogos (PUF-199).
 * El registro las pide sin sesión. Si el cuerpo no trae todas las listas, no se inventa un respaldo.
 *
 * Sin dependencias ni alias de importación: lo corre también `npm test` con Node.
 */
import type { CatalogosResponse } from "@/lib/inscripciones.types"

function esListaDeTextos(valor: unknown): valor is string[] {
  return Array.isArray(valor) && valor.every((v) => typeof v === "string")
}

/**
 * Las listas del contrato, o null si el cuerpo no tiene esa forma.
 * No completa listas faltantes ni reordena: el servicio manda solo valores activos, en orden.
 */
export function catalogosDesdeRespuesta(data: unknown): CatalogosResponse | null {
  if (data == null || typeof data !== "object") return null
  const o = data as Record<string, unknown>
  if (
    !esListaDeTextos(o.tipoDocumento) ||
    !esListaDeTextos(o.sexo) ||
    !esListaDeTextos(o.parentesco) ||
    !esListaDeTextos(o.parentescoAdulto) ||
    !esListaDeTextos(o.nivelEscolar)
  ) {
    return null
  }
  return {
    tipoDocumento: o.tipoDocumento,
    sexo: o.sexo,
    parentesco: o.parentesco,
    parentescoAdulto: o.parentescoAdulto,
    nivelEscolar: o.nivelEscolar,
  }
}
