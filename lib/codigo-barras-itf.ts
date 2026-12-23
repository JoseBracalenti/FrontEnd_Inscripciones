/**
 * Simbología Interleaved 2 of 5 (ITF) del código de barras del volante de pago (PUF-47).
 *
 * El código de la municipalidad tiene 54 dígitos (cantidad par) y su dígito verificador ya es el último, así que la
 * simbología no agrega uno propio. Cada par de dígitos se codifica intercalando el primero en las barras y el segundo
 * en los espacios, con patrones de 5 elementos (2 anchos y 3 angostos).
 *
 * Sin dependencias ni alias de importación: lo corre también `npm test` con Node.
 */

/** Ancho de un elemento angosto y de uno ancho, en módulos: relación 3:1 (la simbología pide al menos 2,5:1). */
export const MODULOS_ANGOSTO = 1
export const MODULOS_ANCHO = 3

/** Zona de silencio a cada lado del código, en módulos (la simbología pide al menos 10). */
export const MODULOS_ZONA_SILENCIO = 10

const N = MODULOS_ANGOSTO
const W = MODULOS_ANCHO

/** Patrón de cada dígito, del 0 al 9. */
const PATRONES: readonly (readonly number[])[] = [
  [N, N, W, W, N],
  [W, N, N, N, W],
  [N, W, N, N, W],
  [W, W, N, N, N],
  [N, N, W, N, W],
  [W, N, W, N, N],
  [N, W, W, N, N],
  [N, N, N, W, W],
  [W, N, N, W, N],
  [N, W, N, W, N],
]

/** Barra angosta, espacio angosto, barra angosta, espacio angosto. */
const INICIO = [N, N, N, N]

/** Barra ancha, espacio angosto, barra angosta. */
const FIN = [W, N, N]

/**
 * Anchos en módulos de los elementos del código, alternando barra y espacio: empieza y termina con una barra.
 * No incluye la zona de silencio.
 */
export function anchosItf(digitos: string): number[] {
  if (!/^\d+$/.test(digitos) || digitos.length % 2 !== 0) {
    throw new Error("El código Interleaved 2 of 5 necesita una cantidad par de dígitos")
  }

  const anchos = [...INICIO]
  for (let i = 0; i < digitos.length; i += 2) {
    const barras = PATRONES[Number(digitos[i])]
    const espacios = PATRONES[Number(digitos[i + 1])]
    for (let j = 0; j < 5; j++) {
      anchos.push(barras[j], espacios[j])
    }
  }
  anchos.push(...FIN)
  return anchos
}

export interface BarraItf {
  /** Posición del borde izquierdo, en módulos desde el borde del código (zona de silencio incluida). */
  x: number
  ancho: number
}

/** Barras a dibujar y ancho total en módulos, con la zona de silencio de los dos lados. */
export function barrasItf(digitos: string): { barras: BarraItf[]; anchoTotal: number } {
  const barras: BarraItf[] = []
  let x = MODULOS_ZONA_SILENCIO
  anchosItf(digitos).forEach((ancho, i) => {
    if (i % 2 === 0) barras.push({ x, ancho })
    x += ancho
  })
  return { barras, anchoTotal: x + MODULOS_ZONA_SILENCIO }
}
