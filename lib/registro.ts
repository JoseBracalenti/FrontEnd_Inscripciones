/**
 * Reglas del responsable en el registro público (POST /api/v1/inscripciones/alumnos, PUF-123), las mismas que aplica
 * Servicio_Inscripciones en AlumnoFichaSupport#validarResponsableRegistro, para avisarlas antes de enviar:
 * - Alumno menor de 18: su padre, madre o tutor, con nombre, apellido, número de documento, fecha de nacimiento,
 *   domicilio, teléfono y un email válido (P-26). No se controla la edad del responsable.
 * - Alumno mayor: el contacto de emergencia es opcional (C-44); si lo carga, nombre, apellido y teléfono, y el email,
 *   si lo pone, válido (02-RF-19).
 * - En ningún caso el responsable puede tener el documento del alumno.
 *
 * Sin dependencias ni alias de importación (los tipos se borran al ejecutar): lo corre también `npm test` con Node.
 */
import type { DatosResponsableDto } from "@/lib/inscripciones.types"

/** algo@dominio.algo, sin espacios: el control del backend para el email del responsable (AlumnoFichaSupport.EMAIL). */
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** El responsable como lo carga el formulario: los campos de DatosResponsableDto, todos como texto ("" = sin dato). */
export type ResponsableForm = { [K in keyof Required<DatosResponsableDto>]: string }

export const RESPONSABLE_VACIO: ResponsableForm = {
  nombre: "",
  apellido: "",
  tipoDocumento: "",
  numeroDocumento: "",
  fechaNacimiento: "",
  parentesco: "",
  domicilio: "",
  localidad: "",
  telefono: "",
  email: "",
  sexo: "",
  ocupacion: "",
}

/** Lo que el registro le pide a un mayor de su contacto de emergencia; al tutor de un menor se le piden todos los campos. */
const CAMPOS_CONTACTO =["nombre", "apellido", "parentesco", "telefono", "email"] as const

/** true si un mayor empezó a cargar su contacto de emergencia: desde ese momento se valida y se envía. */
export function contactoCargado(r: ResponsableForm): boolean {
  return CAMPOS_CONTACTO.some((campo) => r[campo].trim() !== "")
}

/**
 * Lo que se envía como responsable: sin espacios alrededor y sin los campos vacíos. De un mayor van solo los campos de
 * contacto, los únicos que ve: si antes cargó otros como menor (y después corrigió su fecha), no viajan ocultos.
 */
export function datosResponsable(r: ResponsableForm, menor: boolean): DatosResponsableDto {
  const campos = menor ? (Object.keys(RESPONSABLE_VACIO) as (keyof ResponsableForm)[]) : CAMPOS_CONTACTO
  const dto: DatosResponsableDto = { nombre: r.nombre.trim(), apellido: r.apellido.trim() }
  for (const campo of campos) {
    const valor = r[campo].trim()
    if (valor !== "") dto[campo] = valor
  }
  return dto
}

function vacio(s: string | null | undefined): boolean {
  return s == null || s.trim() === ""
}

/** Los datos obligatorios que faltan, con el nombre que ve el usuario y en el orden del formulario. */
export function faltantesResponsable(r: DatosResponsableDto, menor: boolean): string[] {
  return [
    vacio(r.nombre) && "nombre",
    vacio(r.apellido) && "apellido",
    menor && vacio(r.numeroDocumento) && "número de documento",
    menor && vacio(r.fechaNacimiento) && "fecha de nacimiento",
    menor && vacio(r.domicilio) && "domicilio",
    vacio(r.telefono) && "teléfono",
    menor && vacio(r.email) && "email",
  ].filter((d): d is string => !!d)
}

/** "del responsable" o "del contacto de emergencia", para armar los mensajes. */
export function deResponsable(menor: boolean): string {
  return menor ? "del responsable" : "del contacto de emergencia"
}

/** El documento repetido o el email mal escrito, como mensaje para el usuario; null si no hay ninguno de los dos. */
export function errorResponsable(r: DatosResponsableDto, menor: boolean, documentoAlumno: string): string | null {
  const de = deResponsable(menor)
  // El backend lo rechaza siempre: el responsable se guarda en la persona pública de su documento y pisaría la del alumno
  const documento = r.numeroDocumento?.trim()
  if (documento && documento === documentoAlumno.trim()) {
    return `El documento ${de} no puede ser el mismo que el tuyo`
  }
  const email = r.email?.trim()
  if (email && !EMAIL_REGEX.test(email)) {
    return `El email ${de} no es válido`
  }
  return null
}

/** Campo del cuerpo del pedido en un 400 de inscripciones: "alumno.email", "responsable.telefono", "username". */
const PREFIJO_CAMPO = /^(?:(?:alumno|responsable)\.\w+|username|password): /

/**
 * Un 400 de validación llega como "responsable.telefono: Teléfono del responsable es requerido; responsable.email: ..."
 * (GlobalExceptionHandler y AlumnoFichaSupport). Para el usuario se sacan los nombres de campo y queda una oración por
 * error. Cualquier otro mensaje ("El email ya está en uso: ...") queda igual.
 */
export function mensajeLegible(mensaje: string): string {
  const partes = mensaje.split("; ")
  if (!partes.some((p) => PREFIJO_CAMPO.test(p))) return mensaje
  return partes.map((p) => p.replace(PREFIJO_CAMPO, "")).join(". ")
}
