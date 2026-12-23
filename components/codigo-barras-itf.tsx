import { barrasItf } from "@/lib/codigo-barras-itf"
import { cn } from "@/lib/utils"

/**
 * Ancho impreso de un módulo (la barra angosta): 0,25 mm, dentro de lo habitual para códigos de facturas. Con 54
 * dígitos y la zona de silencio el código mide 128,75 mm, así que entra en una hoja A4 sin achicarse.
 */
const MODULO_MM = 0.25

/** Alto de las barras: 76 módulos, 19 mm (la simbología recomienda al menos el 15 % del largo sin la zona de silencio). */
const ALTO_MODULOS = 76

/**
 * Código de barras Interleaved 2 of 5 dibujado en SVG, con los dígitos legibles debajo. En pantalla se achica para
 * entrar en el ancho disponible; al imprimir sale en su tamaño real.
 */
export function CodigoBarrasItf({ digitos, className }: { digitos: string; className?: string }) {
  const { barras, anchoTotal } = barrasItf(digitos)

  return (
    <figure className={cn("flex flex-col items-center", className)}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`0 0 ${anchoTotal} ${ALTO_MODULOS}`}
        width={`${anchoTotal * MODULO_MM}mm`}
        height={`${ALTO_MODULOS * MODULO_MM}mm`}
        style={{ maxWidth: "100%", height: "auto" }}
        shapeRendering="crispEdges"
        role="img"
        aria-label={`Código de barras ${digitos}`}
      >
        <rect width={anchoTotal} height={ALTO_MODULOS} fill="#ffffff" />
        {barras.map((barra) => (
          <rect key={barra.x} x={barra.x} width={barra.ancho} height={ALTO_MODULOS} fill="#000000" />
        ))}
      </svg>
      <figcaption className="mt-1 font-mono text-[9pt] tracking-wider text-black">{digitos}</figcaption>
    </figure>
  )
}
