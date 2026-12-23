/**
 * Edad del alumno como la calcula Servicio_Inscripciones, que con ella decide si es menor y qué datos del responsable
 * exige (AlumnoFichaSupport.esMenor, PerfilAlumnoService.computeEdad).
 *
 * Sin dependencias ni alias de importación: lo corre también `npm test` con Node.
 */

/** Desde esta edad el alumno es mayor: el backend deja de pedir padre, madre o tutor (AlumnoFichaSupport.EDAD_MINORIA). */
export const EDAD_MINORIA = 18

/**
 * Años cumplidos a hoy, como ChronoUnit.YEARS.between(fechaNacimiento, LocalDate.now()) en el backend: el año se
 * cuenta recién el día del cumpleaños (quien nació un 29 de febrero los cumple el 1 de marzo en los años no bisiestos).
 *
 * La fecha "aaaa-mm-dd" se toma por sus partes y no con `new Date(fecha)`: una fecha ISO sin hora se interpreta como
 * medianoche UTC, que en Argentina (UTC-3) cae el día anterior, y el día del cumpleaños daba un año menos que el backend.
 *
 * @returns null si no hay fecha o no tiene ese formato
 */
export function calcularEdad(fechaNacimiento: string | null | undefined, hoy: Date = new Date()): number | null {
  if (!fechaNacimiento) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(fechaNacimiento)
  if (!match) return null
  const [anio, mes, dia] = match.slice(1).map(Number)
  const mesHoy = hoy.getMonth() + 1
  const cumplioEsteAnio = mesHoy > mes || (mesHoy === mes && hoy.getDate() >= dia)
  return hoy.getFullYear() - anio - (cumplioEsteAnio ? 0 : 1)
}

/** Menor de edad para el backend. Sin fecha cuenta como mayor, como en el perfil (PerfilAlumnoService.computeEdad). */
export function esMenor(fechaNacimiento: string | null | undefined, hoy: Date = new Date()): boolean {
  const edad = calcularEdad(fechaNacimiento, hoy)
  return edad !== null && edad < EDAD_MINORIA
}
