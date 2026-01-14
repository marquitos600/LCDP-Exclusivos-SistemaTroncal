import { NextRequest, NextResponse } from 'next/server'
import { obtenerUsuarioDeRequest } from '@/lib/auth/auth-helpers'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/auth/sesion
 * Verificar sesión actual y obtener datos del usuario
 */
export async function GET(request: NextRequest) {
  try {
    const usuario = await obtenerUsuarioDeRequest(request)

    if (!usuario) {
      return NextResponse.json(
        {
          success: false,
          autenticado: false,
          error: 'No hay sesión activa'
        },
        { status: 401 }
      )
    }

    return NextResponse.json({
      success: true,
      autenticado: true,
      usuario
    })

  } catch (error) {
    console.error('Error al verificar sesión:', error)
    return NextResponse.json(
      {
        success: false,
        autenticado: false,
        error: 'Error interno del servidor'
      },
      { status: 500 }
    )
  }
}
