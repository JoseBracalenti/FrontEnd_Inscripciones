/**
 * GET /api/v1/inscripciones/catalogos — listas de la ficha (sin sesión).
 * Solo valores activos, en el orden en que se muestran. El valor de cada lista es el texto que se envía al escribir.
 */
export interface CatalogosResponse {
  tipoDocumento: string[]
  sexo: string[]
  /** Responsable de un menor: madre, padre o tutor. */
  parentesco: string[]
  /** Contacto de un alumno adulto: suma «Otro». */
  parentescoAdulto: string[]
  nivelEscolar: string[]
}

/**
 * GET /api/v1/inscripciones/cursos-disponibles?anio=<number>
 */

export interface DivisionHorarioDto {
  id: number
  letra: string
  horarios: string
  /** null = sin límite de cupo (así lo trata el backend) */
  cupo: number | null
  cantidadInscriptos: number
  instrumentoDescripcion?: string | null
}

export interface CursoDisponibleDto {
  id: number
  descripcion: string
  /** null = sin límite de edad (P-21: solo los preparatorios de inglés tienen máximo) */
  edadMinima: number | null
  edadMaxima: number | null
  /** null si el curso no tiene carrera asociada */
  carreraId: number | null
  carreraNombre: string | null
  /** Costo de matrícula del curso en el ciclo. Nunca es null: los cursos sin costo cargado no se listan. */
  montoMatricula: number
  divisiones: DivisionHorarioDto[]
}

/**
 * POST /api/v1/inscripciones/matricular
 */

export interface MatriculaRequest {
  idDivisionHorario: number
  tipoPago: "CONTADO" | "FINANCIADO"
}

export interface MatriculaResponse {
  idInscripcionAcademica: number
  iduInscripcionPublic: number
  idDivisionHorario: number
  idCurso: number
  anio: number
}

/**
 * 201 de «cuotas pendientes» (GlobalExceptionHandler): la inscripción quedó registrada pero deuda no generó las
 * cuotas. inscripcionId es el id de la inscripción pública, el mismo que iduInscripcionPublic en la respuesta normal.
 */
export interface CuotasPendienteBody {
  message: string
  inscripcionId: number
}

/** Lo que puede responder el 201 de POST /matricular */
export type MatriculaResultado = MatriculaResponse | CuotasPendienteBody

export function esCuotasPendientes(res: MatriculaResultado): res is CuotasPendienteBody {
  return "inscripcionId" in res && res.inscripcionId != null
}

/**
 * POST /api/v1/inscripciones/alumnos — register new student (alta alumno).
 */

export interface DatosAlumnoDto {
  nombre: string
  apellido: string
  tipoDocumento?: string | null
  numeroDocumento: string
  domicilio: string
  localidad: string
  telefono?: string | null
  escuela?: string | null
  nivelEscolar?: string | null
  /** Obligatorio (C-12): el backend lo valida con @NotBlank y @Email */
  email: string
  fechaNacimiento: string
  poseeCud?: boolean | null
  discapacidad?: string | null
  sexo: string
  ocupacion?: string | null
}

/**
 * Responsable del alumno (PUF-123). Qué campos son obligatorios depende de la edad del alumno y no se ve en el tipo:
 * las reglas están en lib/registro.ts, copiadas de AlumnoFichaSupport#validarResponsableRegistro.
 */
export interface DatosResponsableDto {
  nombre: string
  apellido: string
  tipoDocumento?: string | null
  numeroDocumento?: string | null
  /** "aaaa-mm-dd". Obligatoria para el tutor de un menor, como dato de contacto: no se controla su edad. */
  fechaNacimiento?: string | null
  parentesco?: string | null
  domicilio?: string | null
  localidad?: string | null
  telefono?: string | null
  email?: string | null
  sexo?: string | null
  ocupacion?: string | null
}

export interface AltaAlumnoRequest {
  alumno: DatosAlumnoDto
  username: string
  password: string
  /** Obligatorio si el alumno es menor (su padre, madre o tutor); si es mayor, su contacto de emergencia, opcional */
  responsable?: DatosResponsableDto
}

export interface AlumnoResponse {
  id: number
  nombre: string
  apellido: string
  tipoDocumento?: string | null
  numeroDocumento: string
  domicilio: string
  localidad: string
  telefono?: string | null
  escuela?: string | null
  nivelEscolar?: string | null
  email?: string | null
  fechaNacimiento: string
  poseeCud?: boolean | null
  discapacidad?: string | null
  username: string
  /** true when a student record with the same document already existed and was updated/linked; false when created from scratch */
  existedPreviously?: boolean
}

/**
 * GET /api/v1/inscripciones/perfil — authenticated student's personal profile.
 */

export interface ResponsablePerfilDto {
  nombre: string
  apellido: string
  tipoDocumento?: string | null
  numeroDocumento?: string | null
  /** Solo la completa la ficha administrativa (vive en la persona pública del responsable): en el perfil viene null */
  fechaNacimiento?: string | null
  parentesco?: string | null
  domicilio?: string | null
  localidad?: string | null
  telefono?: string | null
  email?: string | null
  sexo?: string | null
  ocupacion?: string | null
}

export interface PerfilAlumnoResponse {
  nombre: string
  apellido: string
  tipoDocumento?: string | null
  numeroDocumento: string
  domicilio: string
  localidad: string
  telefono?: string | null
  escuela?: string | null
  nivelEscolar?: string | null
  email?: string | null
  fechaNacimiento: string
  poseeCud?: boolean | null
  discapacidad?: string | null
  sexo: string
  ocupacion?: string | null
  /** Solo viene si el alumno es menor de 18 */
  responsable?: ResponsablePerfilDto | null
}
