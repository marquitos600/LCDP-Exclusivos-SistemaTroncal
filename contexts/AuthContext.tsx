"use client"

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Usuario, LoginDTO, ActualizarUsuarioDTO, CambiarPasswordDTO, PermisoRol } from '@/lib/types/auth'

interface AuthContextType {
  usuario: Usuario | null
  cargando: boolean
  login: (credentials: LoginDTO) => Promise<void>
  logout: () => Promise<void>
  actualizarPerfil: (data: ActualizarUsuarioDTO) => Promise<void>
  cambiarPassword: (data: CambiarPasswordDTO) => Promise<void>
  tienePermiso: (pagina: string, accion?: 'ver' | 'crear' | 'editar' | 'eliminar') => boolean
  recargarUsuario: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [permisos, setPermisos] = useState<PermisoRol[]>([])
  const [cargando, setCargando] = useState(true)
  const router = useRouter()

  // Verificar sesión al cargar
  useEffect(() => {
    verificarSesion()
  }, [])

  const verificarSesion = async () => {
    try {
      const response = await fetch('/api/auth/sesion')
      const data = await response.json()

      if (data.success && data.usuario) {
        setUsuario(data.usuario)
        // Cargar permisos del usuario
        await cargarPermisos()
      } else {
        setUsuario(null)
        setPermisos([])
      }
    } catch (error) {
      console.error('Error al verificar sesión:', error)
      setUsuario(null)
      setPermisos([])
    } finally {
      setCargando(false)
    }
  }

  const cargarPermisos = async () => {
    try {
      const response = await fetch('/api/auth/permisos')
      const data = await response.json()

      if (data.success && data.data) {
        setPermisos(data.data)
      }
    } catch (error) {
      console.error('Error al cargar permisos:', error)
      setPermisos([])
    }
  }

  const login = async (credentials: LoginDTO) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials)
      })

      const data = await response.json()

      if (data.success && data.usuario) {
        setUsuario(data.usuario)
        // Cargar permisos después del login
        await cargarPermisos()
        toast.success(`Bienvenido ${data.usuario.nombre}!`)
        router.push('/')
      } else {
        throw new Error(data.error || 'Error al iniciar sesión')
      }
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message)
      } else {
        toast.error('Error al iniciar sesión')
      }
      throw error
    }
  }

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      setUsuario(null)
      toast.success('Sesión cerrada')
      router.push('/login')
    } catch (error) {
      console.error('Error al cerrar sesión:', error)
      toast.error('Error al cerrar sesión')
    }
  }

  const actualizarPerfil = async (data: ActualizarUsuarioDTO) => {
    if (!usuario) return

    try {
      const response = await fetch(`/api/usuarios/${usuario.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })

      const result = await response.json()

      if (result.success) {
        setUsuario(result.data)
        toast.success('Perfil actualizado')
      } else {
        throw new Error(result.error || 'Error al actualizar perfil')
      }
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message)
      } else {
        toast.error('Error al actualizar perfil')
      }
      throw error
    }
  }

  const cambiarPassword = async (data: CambiarPasswordDTO) => {
    if (!usuario) return

    try {
      const response = await fetch(`/api/usuarios/${usuario.id}/cambiar-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })

      const result = await response.json()

      if (result.success) {
        toast.success('Contraseña cambiada exitosamente')
      } else {
        throw new Error(result.error || 'Error al cambiar contraseña')
      }
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message)
      } else {
        toast.error('Error al cambiar contraseña')
      }
      throw error
    }
  }

  const tienePermiso = (pagina: string, accion: 'ver' | 'crear' | 'editar' | 'eliminar' = 'ver'): boolean => {
    if (!usuario) return false

    // Los administradores tienen todos los permisos
    if (usuario.rol === 'administrador') return true

    // Buscar el permiso para esta página
    const permiso = permisos.find(p => p.pagina === pagina)

    if (!permiso) return false

    // Verificar la acción específica
    switch (accion) {
      case 'ver':
        return permiso.puede_ver
      case 'crear':
        return permiso.puede_crear
      case 'editar':
        return permiso.puede_editar
      case 'eliminar':
        return permiso.puede_eliminar
      default:
        return false
    }
  }

  const recargarUsuario = async () => {
    await verificarSesion()
  }

  return (
    <AuthContext.Provider
      value={{
        usuario,
        cargando,
        login,
        logout,
        actualizarPerfil,
        cambiarPassword,
        tienePermiso,
        recargarUsuario
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider')
  }
  return context
}
