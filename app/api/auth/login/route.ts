import { NextRequest, NextResponse } from 'next/server'
import { AuthModel } from '@/lib/database/auth-models'
import { LoginDTO } from '@/lib/types/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  console.log('[LOGIN] POST request received')

  try {
    console.log('[LOGIN] Parsing request body...')
    const body: LoginDTO = await request.json()
    console.log('[LOGIN] Request body parsed:', { email: body.email })

    // Validaciones
    if (!body.email || !body.email.trim()) {
      return NextResponse.json(
        {
          success: false,
          error: 'El email es requerido'
        },
        { status: 400 }
      )
    }

    if (!body.password || !body.password.trim()) {
      return NextResponse.json(
        {
          success: false,
          error: 'La contraseña es requerida'
        },
        { status: 400 }
      )
    }

    // Obtener IP y User Agent para el registro de sesión
    const ipAddress = request.headers.get('x-forwarded-for') ||
                     request.headers.get('x-real-ip') ||
                     'unknown'
    const userAgent = request.headers.get('user-agent') || 'unknown'

    // Intentar login
    const { usuario, token } = await AuthModel.login(body, ipAddress, userAgent)

    // Crear respuesta con cookie
    const response = NextResponse.json(
      {
        success: true,
        usuario,
        token,
        mensaje: 'Login exitoso'
      },
      { status: 200 }
    )

    // Configurar cookie de autenticación
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
      maxAge: body.recordarme ? 30 * 24 * 60 * 60 : 24 * 60 * 60 // 30 días o 1 día
    }

    response.cookies.set('auth_token', token, cookieOptions)

    return response

  } catch (error) {
    console.error('[LOGIN] Error en login:', error)

    if (error instanceof Error) {
      return NextResponse.json(
        {
          success: false,
          error: error.message
        },
        { status: 401 }
      )
    }

    return NextResponse.json(
      {
        success: false,
        error: 'Error interno del servidor'
      },
      { status: 500 }
    )
  }
}

// Handler para OPTIONS (CORS preflight)
export async function OPTIONS(request: NextRequest) {
  console.log('[LOGIN] OPTIONS request received')
  return NextResponse.json({ ok: true }, { status: 200 })
}

// Handler GET para debugging
export async function GET(request: NextRequest) {
  console.log('[LOGIN] GET request received - endpoint is alive')
  return NextResponse.json({
    message: 'Login endpoint is working',
    method: 'POST',
    runtime: runtime,
    timestamp: new Date().toISOString()
  })
}
