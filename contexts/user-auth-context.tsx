"use client"

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react"
import { authService } from "@/lib/services/auth.service"
import { inscripcionesService } from "@/lib/services/inscripciones.service"
import * as tokenStorage from "@/lib/utils/token-storage"
import { esMenor } from "@/lib/edad"
import { mensajeLegible } from "@/lib/registro"
import type { AuthProfile } from "@/lib/auth.types"
import type {
  AltaAlumnoRequest,
  DatosResponsableDto,
  PerfilAlumnoResponse,
  ResponsablePerfilDto,
} from "@/lib/inscripciones.types"

export interface UserProfile {
  id: string
  email: string
  dni: string
  nombre: string
  apellido: string
  fechaNacimiento: string
  domicilio: string
  telefono: string
  esMenor: boolean
  /** Padre, madre o tutor, tal como lo devuelve el perfil: solo viene si el alumno es menor */
  responsable: ResponsablePerfilDto | null
  // Estado
  existiaEnSistema: boolean
  createdAt: string
}

interface UserAuthContextType {
  user: UserProfile | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  register: (data: RegisterData) => Promise<{ success: boolean; error?: string }>
  logout: () => void
  updateProfile: (data: Partial<UserProfile>) => void
}

export interface RegisterData {
  username: string
  password: string
  // alumno (DatosAlumnoDto)
  nombre: string
  apellido: string
  numeroDocumento: string
  tipoDocumento?: string
  domicilio: string
  localidad: string
  telefono?: string
  email: string
  fechaNacimiento: string
  sexo: string
  escuela?: string
  nivelEscolar?: string
  poseeCud?: boolean
  discapacidad?: string
  ocupacion?: string
  /** Obligatorio si es menor; si es mayor, su contacto de emergencia (opcional). Ya validado: ver lib/registro.ts */
  responsable?: DatosResponsableDto
}

const UserAuthContext = createContext<UserAuthContextType | undefined>(undefined)

const REFRESH_INTERVAL_MS = 14 * 60 * 1000 // 14 minutes

function authProfileToUserProfile(profile: AuthProfile): UserProfile {
  return {
    id: profile.id,
    email: profile.email,
    nombre: profile.username || profile.email,
    apellido: "",
    dni: "",
    fechaNacimiento: "",
    domicilio: "",
    telefono: "",
    esMenor: false,
    responsable: null,
    existiaEnSistema: false,
    createdAt: new Date().toISOString(),
  }
}

function perfilAlumnoToUserProfile(authId: string, perfil: PerfilAlumnoResponse): UserProfile {
  return {
    id: authId,
    email: perfil.email ?? "",
    dni: perfil.numeroDocumento ?? "",
    nombre: perfil.nombre,
    apellido: perfil.apellido,
    fechaNacimiento: perfil.fechaNacimiento ?? "",
    domicilio: perfil.domicilio ?? "",
    telefono: perfil.telefono ?? "",
    esMenor: esMenor(perfil.fechaNacimiento),
    responsable: perfil.responsable ?? null,
    // El perfil no lo informa: solo el alta (AlumnoResponse.existedPreviously), que lo marca en register()
    existiaEnSistema: false,
    createdAt: new Date().toISOString(),
  }
}

async function fetchFullUserProfile(authProfile: AuthProfile): Promise<UserProfile> {
  try {
    const perfil = await inscripcionesService.getPerfil()
    return perfilAlumnoToUserProfile(authProfile.id, perfil)
  } catch {
    return authProfileToUserProfile(authProfile)
  }
}

export function UserAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const refreshIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const checkAuth = useCallback(async () => {
    const refresh = tokenStorage.getRefreshToken()
    const sesion = tokenStorage.sesionGuardada(tokenStorage.getAccessToken(), refresh)
    if (sesion === "sin-sesion") {
      tokenStorage.clearTokens()
      setUser(null)
      setIsLoading(false)
      return
    }
    try {
      // Access token vencido con la sesión viva (por ejemplo, el volante abierto en otra pestaña): se renueva, y la
      // sesión se cierra solo si eso falla
      if (sesion === "renovar" && refresh) await authService.refreshToken(refresh)
      const authProfile = await authService.getProfile()
      const fullProfile = await fetchFullUserProfile(authProfile)
      setUser(fullProfile)
      if (typeof window !== "undefined") {
        localStorage.setItem("liceo_student_user", JSON.stringify(fullProfile))
      }
    } catch {
      tokenStorage.clearTokens()
      setUser(null)
      if (typeof window !== "undefined") localStorage.removeItem("liceo_student_user")
    } finally {
      setIsLoading(false)
    }
  }, [])

  const setupAutoRefresh = useCallback(() => {
    if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current)
    refreshIntervalRef.current = setInterval(async () => {
      const accessToken = tokenStorage.getAccessToken()
      const refresh = tokenStorage.getRefreshToken()
      if (!accessToken || !refresh) return
      if (!tokenStorage.isTokenExpired(accessToken)) return
      try {
        await authService.refreshToken(refresh)
        await checkAuth()
      } catch {
        tokenStorage.clearTokens()
        setUser(null)
        if (refreshIntervalRef.current) {
          clearInterval(refreshIntervalRef.current)
          refreshIntervalRef.current = null
        }
      }
    }, REFRESH_INTERVAL_MS)
  }, [checkAuth])

  useEffect(() => {
    checkAuth().then(() => {
      const accessToken = tokenStorage.getAccessToken()
      if (accessToken && !tokenStorage.isTokenExpired(accessToken)) {
        setupAutoRefresh()
      }
    })
    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current)
        refreshIntervalRef.current = null
      }
    }
  }, [checkAuth, setupAutoRefresh])

  const login = useCallback(async (emailOrUsername: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      await authService.login(emailOrUsername, password)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Credenciales incorrectas"
      return { success: false, error: message }
    }
    try {
      const authProfile = await authService.getProfile()
      const fullProfile = await fetchFullUserProfile(authProfile)
      setUser(fullProfile)
      if (typeof window !== "undefined") {
        localStorage.setItem("liceo_student_user", JSON.stringify(fullProfile))
      }
      setupAutoRefresh()
      return { success: true }
    } catch {
      tokenStorage.clearTokens()
      return { success: false, error: "Sesión iniciada pero no se pudo cargar tu perfil. Intentá de nuevo." }
    }
  }, [setupAutoRefresh])

  const register = useCallback(async (data: RegisterData): Promise<{ success: boolean; error?: string }> => {
    const alumno = {
      nombre: data.nombre,
      apellido: data.apellido,
      numeroDocumento: data.numeroDocumento,
      domicilio: data.domicilio,
      localidad: data.localidad,
      email: data.email,
      fechaNacimiento: data.fechaNacimiento,
      sexo: data.sexo,
      ...(data.tipoDocumento && { tipoDocumento: data.tipoDocumento }),
      ...(data.telefono != null && data.telefono !== "" && { telefono: data.telefono }),
      ...(data.escuela != null && data.escuela !== "" && { escuela: data.escuela }),
      ...(data.nivelEscolar != null && data.nivelEscolar !== "" && { nivelEscolar: data.nivelEscolar }),
      ...(data.poseeCud != null && { poseeCud: data.poseeCud }),
      ...(data.discapacidad != null && data.discapacidad !== "" && { discapacidad: data.discapacidad }),
      ...(data.ocupacion != null && data.ocupacion !== "" && { ocupacion: data.ocupacion }),
    }
    const payload: AltaAlumnoRequest = {
      alumno,
      username: data.username,
      password: data.password,
      ...(data.responsable && { responsable: data.responsable }),
    }
    try {
      const response = await inscripcionesService.registerAlumno(payload)
      try {
        await authService.login(response.username, data.password)
        const authProfile = await authService.getProfile()
        const fullProfile = await fetchFullUserProfile(authProfile)
        if (response.existedPreviously === true) {
          fullProfile.existiaEnSistema = true
        }
        setUser(fullProfile)
        if (typeof window !== "undefined") {
          localStorage.setItem("liceo_student_user", JSON.stringify(fullProfile))
        }
        setupAutoRefresh()
        return { success: true }
      } catch {
        return {
          success: false,
          error: "Cuenta creada pero no se pudo iniciar sesión. Intentá iniciar sesión con tu usuario y contraseña.",
        }
      }
    } catch (err) {
      const message = err instanceof Error ? mensajeLegible(err.message) : "Error al crear la cuenta"
      return { success: false, error: message }
    }
  }, [setupAutoRefresh])

  const logout = useCallback(() => {
    authService.logout()
    setUser(null)
    if (typeof window !== "undefined") localStorage.removeItem("liceo_student_user")
    if (refreshIntervalRef.current) {
      clearInterval(refreshIntervalRef.current)
      refreshIntervalRef.current = null
    }
  }, [])

  const updateProfile = useCallback((data: Partial<UserProfile>) => {
    setUser(prev => {
      if (!prev) return null
      const updated = { ...prev, ...data }
      if (typeof window !== "undefined") {
        localStorage.setItem("liceo_student_user", JSON.stringify(updated))
      }
      return updated
    })
  }, [])

  return (
    <UserAuthContext.Provider value={{ user, isLoading, login, register, logout, updateProfile }}>
      {children}
    </UserAuthContext.Provider>
  )
}

export function useUserAuth() {
  const context = useContext(UserAuthContext)
  if (context === undefined) {
    throw new Error("useUserAuth must be used within a UserAuthProvider")
  }
  return context
}
