import { NextRequest, NextResponse } from 'next/server'
import { PermisoModel } from '@/lib/database/auth-models'
import { obtenerUsuarioDeRequest } from '@/lib/auth/auth-helpers'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/auth/permisos
 * Obtener permisos del usuario actual
 */
export async function GET(request: NextRequest) {
  try {
    const usuario = await obtenerUsuarioDeRequest(request)

    if (!usuario) {
      return NextResponse.json(
        { success: false, error: 'No autenticado' },
        { status: 401 }
      )
    }

    // Obtener permisos del rol del usuario
    const permisos = await PermisoModel.obtenerPorRol(usuario.rol)

    return NextResponse.json({
      success: true,
      data: permisos
    })
  } catch (error) {
    console.error('Error al obtener permisos:', error)
    return NextResponse.json(
      { success: false, error: 'Error al obtener permisos' },
      { status: 500 }
    )
  }
}
