/**
 * Qué se le muestra al alumno de cada inscripción en «Mi historia académica»: el badge de situación o de promoción,
 * la ayuda de un resultado sin confirmar y si se ve el estado crudo de la inscripción.
 *
 * El texto de la situación lo arma el servicio (`situacionTexto`): acá no se traduce ni se infiere la regla.
 * Si el servicio todavía no manda `situacionTexto`, se sigue mostrando `estadoPromocion` como hasta ahora.
 *
 * Sin dependencias ni alias de importación: lo corre también `npm test` con Node.
 */

export type VarianteBadgeHistoria = "default" | "secondary" | "destructive" | "outline"

/** Campos de la inscripción que usa la presentación. */
export interface InscripcionParaPresentacion {
  situacion?: string | null
  situacionTexto?: string | null
  estadoPromocion?: string | null
  estadoInscripcion?: string | null
}

export interface PresentacionInscripcionHistoria {
  /** Texto del badge de situación o de promoción; null si no se muestra. */
  badgeTexto: string | null
  badgeVariant: VarianteBadgeHistoria | null
  /** Línea de ayuda para SIN_CONFIRMAR; null en el resto. */
  ayuda: string | null
  mostrarEstadoInscripcion: boolean
}

export const AYUDA_SIN_CONFIRMAR =
  "Todavía no está confirmado el resultado. Consultá en secretaría académica."

/** Etiquetas y variantes de estadoPromocion mientras el servicio no mande situacionTexto. */
const ESTADO_PROMOCION: Record<string, { label: string; variant: VarianteBadgeHistoria }> = {
  PROMOVIDO: { label: "Promovido", variant: "default" },
  DEBE_RENDIR_EXAMEN: { label: "Debe rendir examen", variant: "secondary" },
  RECURSA: { label: "Recursa", variant: "destructive" },
  EN_CURSO: { label: "En curso", variant: "outline" },
}

function textoPresente(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null
  const texto = value.trim()
  return texto || null
}

/** Variante del badge de situación: ninguna en rojo. */
export function varianteSituacion(situacion: string | null | undefined): VarianteBadgeHistoria {
  if (situacion === "PROMOVIDO") return "default"
  if (situacion === "SIN_CONFIRMAR" || situacion === "DEBE_RENDIR_EXAMEN") return "secondary"
  return "outline"
}

/**
 * Presentación de una inscripción en la historia académica.
 * Con situacionTexto se muestra ese texto (salvo SIN_CIERRE, que no se muestra) y no estadoPromocion.
 * Si la situación ya dice un resultado, no se muestra el estado interno de la inscripción: las cursadas viejas están
 * ACTIVA y se vería «ACTIVA» junto a «Promovido». Sin resultado todavía (EN_CURSO, SIN_CIERRE) se muestra como siempre.
 */
export function presentacionInscripcionHistoria(
  insc: InscripcionParaPresentacion
): PresentacionInscripcionHistoria {
  const situacion = textoPresente(insc.situacion)
  const situacionTexto = textoPresente(insc.situacionTexto)
  const estadoInscripcion = textoPresente(insc.estadoInscripcion)
  const situacionConResultado =
    situacionTexto != null && situacion !== "EN_CURSO" && situacion !== "SIN_CIERRE"
  const mostrarEstadoInscripcion = estadoInscripcion != null && !situacionConResultado

  if (situacionTexto) {
    if (situacion === "SIN_CIERRE") {
      return {
        badgeTexto: null,
        badgeVariant: null,
        ayuda: null,
        mostrarEstadoInscripcion,
      }
    }
    return {
      badgeTexto: situacionTexto,
      badgeVariant: varianteSituacion(situacion),
      ayuda: situacion === "SIN_CONFIRMAR" ? AYUDA_SIN_CONFIRMAR : null,
      mostrarEstadoInscripcion,
    }
  }

  const promocion = insc.estadoPromocion != null ? ESTADO_PROMOCION[insc.estadoPromocion] : undefined
  return {
    badgeTexto: promocion?.label ?? null,
    badgeVariant: promocion?.variant ?? null,
    ayuda: null,
    mostrarEstadoInscripcion,
  }
}
