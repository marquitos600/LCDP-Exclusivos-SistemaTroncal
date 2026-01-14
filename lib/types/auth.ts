// Tipos para el sistema de autenticación y usuarios

export type Rol = 'administrador' | 'vendedor' | 'inventario'

export interface Usuario {
  id: string
  email: string
  nombre: string
  apellido: string
  telefono?: string
  direccion?: string
  codigo_postal?: string
  nombre_sucursal?: string
  foto_perfil?: string
  rol: Rol
  activo: boolean
  ultimo_login?: Date
  created_at: Date
  updated_at: Date
}

export interface UsuarioConPassword extends Usuario {
  password_hash: string
}

export interface CrearUsuarioDTO {
  email: string
  password: string
  nombre: string
  apellido: string
  telefono?: string
  direccion?: string
  codigo_postal?: string
  nombre_sucursal?: string
  foto_perfil?: string
  rol: Rol
}

export interface ActualizarUsuarioDTO {
  email?: string
  nombre?: string
  apellido?: string
  telefono?: string
  direccion?: string
  codigo_postal?: string
  nombre_sucursal?: string
  foto_perfil?: string
  rol?: Rol
  activo?: boolean
}

export interface CambiarPasswordDTO {
  password_actual: string
  password_nueva: string
  confirmar_password: string
}

export interface LoginDTO {
  email: string
  password: string
  recordarme?: boolean
}

export interface LoginResponse {
  success: boolean
  usuario?: Usuario
  token?: string
  mensaje?: string
  error?: string
}

export interface PermisoRol {
  id: string
  rol: Rol
  pagina: string
  puede_ver: boolean
  puede_crear: boolean
  puede_editar: boolean
  puede_eliminar: boolean
  created_at: Date
  updated_at: Date
}

export interface ActualizarPermisoDTO {
  puede_ver?: boolean
  puede_crear?: boolean
  puede_editar?: boolean
  puede_eliminar?: boolean
}

export interface PasswordResetToken {
  id: string
  usuario_id: string
  token: string
  expira_en: Date
  usado: boolean
  created_at: Date
}

export interface SolicitarRecuperacionDTO {
  email: string
}

export interface ResetearPasswordDTO {
  token: string
  password_nueva: string
  confirmar_password: string
}

export interface Sesion {
  id: string
  usuario_id: string
  token: string
  expira_en: Date
  ip_address?: string
  user_agent?: string
  created_at: Date
  updated_at: Date
}

export interface SesionConUsuario extends Sesion {
  usuario: Usuario
}

// Tipo para el contexto de autenticación (frontend)
export interface AuthContextType {
  usuario: Usuario | null
  cargando: boolean
  login: (credentials: LoginDTO) => Promise<LoginResponse>
  logout: () => Promise<void>
  actualizarPerfil: (data: ActualizarUsuarioDTO) => Promise<void>
  cambiarPassword: (data: CambiarPasswordDTO) => Promise<void>
  tienePermiso: (pagina: string, accion?: 'ver' | 'crear' | 'editar' | 'eliminar') => boolean
}

// Tipo para los filtros de usuarios
export interface FiltrosUsuarios {
  rol?: Rol
  activo?: boolean
  busqueda?: string
  nombre_sucursal?: string
}
