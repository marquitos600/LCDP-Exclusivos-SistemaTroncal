import { NextRequest, NextResponse } from 'next/server'
import { PasswordResetModel, UsuarioModel } from '@/lib/database/auth-models'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const { email, token, nueva_password } = await request.json()

    // Validaciones
    if (!email || !email.trim()) {
      return NextResponse.json(
        { success: false, error: 'El email es obligatorio' },
        { status: 400 }
      )
    }

    if (!token || !token.trim()) {
      return NextResponse.json(
        { success: false, error: 'El código de verificación es obligatorio' },
        { status: 400 }
      )
    }

    if (!nueva_password || nueva_password.length < 6) {
      return NextResponse.json(
        { success: false, error: 'La contraseña debe tener al menos 6 caracteres' },
        { status: 400 }
      )
    }

    // Verificar que el usuario existe
    const usuario = await UsuarioModel.obtenerPorEmail(email.trim())

    if (!usuario) {
      return NextResponse.json(
        { success: false, error: 'Email o código inválido' },
        { status: 400 }
      )
    }

    // Verificar el token
    const tokenValido = await PasswordResetModel.verificar(usuario.id, token.trim())

    if (!tokenValido) {
      return NextResponse.json(
        { success: false, error: 'Código inválido o expirado. Por favor solicita uno nuevo.' },
        { status: 400 }
      )
    }

    // Cambiar la contraseña
    await UsuarioModel.cambiarPassword(usuario.id, nueva_password)

    // Marcar el token como usado
    await PasswordResetModel.marcarComoUsado(usuario.id, token.trim())

    // Invalidar todas las sesiones del usuario por seguridad
    await PasswordResetModel.invalidarSesiones(usuario.id)

    return NextResponse.json({
      success: true,
      mensaje: 'Contraseña restablecida exitosamente. Ya puedes iniciar sesión con tu nueva contraseña.'
    })
  } catch (error) {
    console.error('Error al restablecer contraseña:', error)
    return NextResponse.json(
      { success: false, error: 'Error al restablecer la contraseña' },
      { status: 500 }
    )
  }
}
