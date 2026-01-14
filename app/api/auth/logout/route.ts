import { NextRequest, NextResponse } from 'next/server'
import { AuthModel } from '@/lib/database/auth-models'
import { getAuthToken } from '@/lib/auth/auth-helpers'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const token = getAuthToken(request)

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          error: 'No hay sesión activa'
        },
        { status: 401 }
      )
    }

    // Eliminar sesión de la base de datos
    await AuthModel.logout(token)

    // Crear respuesta
    const response = NextResponse.json(
      {
        success: true,
        mensaje: 'Logout exitoso'
      },
      { status: 200 }
    )

    // Eliminar cookie de autenticación
    response.cookies.delete('auth_token')

    return response

  } catch (error) {
    console.error('Error en logout:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error interno del servidor'
      },
      { status: 500 }
    )
  }
}
