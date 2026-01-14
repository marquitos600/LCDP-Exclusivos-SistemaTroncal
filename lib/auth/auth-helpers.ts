import { NextRequest } from 'next/server'
import { AuthModel, PermisoModel } from '../database/auth-models'
import { Usuario, Rol } from '../types/auth'

/**
 * Obtener token de autenticación de las cookies o headers
 */
export function getAuthToken(request: NextRequest): string | null {
  // Intentar obtener de cookie primero
  const cookieToken = request.cookies.get('auth_token')?.value

  if (cookieToken) {
    return cookieToken
  }

  // Si no hay cookie, intentar obtener del header Authorization
  const authHeader = request.headers.get('authorization')

  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7)
  }

  return null
}

/**
 * Verificar si el usuario está autenticado
 */
export async function verificarAutenticacion(request: NextRequest): Promise<Usuario | null> {
  const token = getAuthToken(request)

  if (!token) {
    return null
  }

  try {
    const usuario = await AuthModel.verificarSesion(token)
    return usuario
  } catch (error) {
    console.error('Error al verificar sesión:', error)
    return null
  }
}

/**
 * Verificar si el usuario tiene permiso para acceder a una página
 */
export async function verificarPermiso(
  usuario: Usuario,
  pagina: string,
  accion: 'ver' | 'crear' | 'editar' | 'eliminar' = 'ver'
): Promise<boolean> {
  try {
    return await PermisoModel.tienePermiso(usuario.rol, pagina, accion)
  } catch (error) {
    console.error('Error al verificar permiso:', error)
    return false
  }
}

/**
 * Rutas públicas que no requieren autenticación
 */
export const RUTAS_PUBLICAS = [
  '/login',
  '/recuperar-password',
  '/resetear-password',
  '/api/auth/login',
  '/api/auth/recuperar-password',
  '/api/auth/resetear-password'
]

/**
 * Verificar si una ruta es pública
 */
export function esRutaPublica(pathname: string): boolean {
  return RUTAS_PUBLICAS.some(ruta => pathname.startsWith(ruta))
}

/**
 * Mapeo de rutas a nombres de páginas para permisos
 */
export const RUTA_A_PAGINA: Record<string, string> = {
  '/': 'dashboard',
  '/dashboard': 'dashboard',
  '/ventas': 'ventas',
  '/reservas': 'reservas',
  '/inventario': 'inventario',
  '/movimientos-stock': 'movimientos-stock',
  '/solicitudes': 'solicitudes',
  '/pedidos': 'pedidos',
  '/reportes': 'reportes',
  '/usuarios': 'usuarios',
  '/configuracion': 'configuracion',
  '/perfil': 'perfil' // Todos pueden ver su propio perfil
}

/**
 * Obtener nombre de página desde pathname
 */
export function obtenerNombrePagina(pathname: string): string | null {
  // Buscar coincidencia exacta primero
  if (RUTA_A_PAGINA[pathname]) {
    return RUTA_A_PAGINA[pathname]
  }

  // Buscar coincidencia por prefijo
  for (const [ruta, pagina] of Object.entries(RUTA_A_PAGINA)) {
    if (pathname.startsWith(ruta) && ruta !== '/') {
      return pagina
    }
  }

  return null
}

/**
 * Extraer usuario de request (para usar en API routes)
 */
export async function obtenerUsuarioDeRequest(request: NextRequest): Promise<Usuario | null> {
  return await verificarAutenticacion(request)
}

/**
 * Verificar si el usuario es administrador
 */
export function esAdministrador(usuario: Usuario): boolean {
  return usuario.rol === 'administrador'
}

/**
 * Verificar si el usuario puede gestionar otros usuarios
 */
export function puedeGestionarUsuarios(usuario: Usuario): boolean {
  return esAdministrador(usuario)
}
