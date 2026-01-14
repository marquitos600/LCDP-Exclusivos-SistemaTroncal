import { NextRequest, NextResponse } from 'next/server'
import { PasswordResetModel } from '@/lib/database/auth-models'
import { UsuarioModel } from '@/lib/database/auth-models'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()

    if (!email || !email.trim()) {
      return NextResponse.json(
        { success: false, error: 'El email es obligatorio' },
        { status: 400 }
      )
    }

    // Verificar que el usuario existe
    const usuario = await UsuarioModel.obtenerPorEmail(email.trim())

    if (!usuario) {
      // Por seguridad, no revelamos si el email existe o no
      return NextResponse.json({
        success: true,
        mensaje: 'Si el email existe en nuestro sistema, recibirás instrucciones para restablecer tu contraseña'
      })
    }

    // Verificar que el usuario está activo
    if (!usuario.activo) {
      return NextResponse.json(
        { success: false, error: 'Esta cuenta está desactivada' },
        { status: 403 }
      )
    }

    // Generar token de recuperación
    const token = await PasswordResetModel.crear(usuario.id)

    // TODO: En producción, aquí enviarías el email con el token
    // Por ahora, simplemente lo mostramos en la consola para desarrollo
    console.log('='.repeat(60))
    console.log('PASSWORD RESET TOKEN GENERADO')
    console.log('='.repeat(60))
    console.log(`Email: ${email}`)
    console.log(`Usuario: ${usuario.nombre} ${usuario.apellido}`)
    console.log(`Token: ${token}`)
    console.log(`Válido por: 24 horas`)
    console.log('='.repeat(60))
    console.log('\nEn producción, este token se enviaría por email.')
    console.log('Para desarrollo, usa este token en la página de restablecimiento.')
    console.log('='.repeat(60))

    return NextResponse.json({
      success: true,
      mensaje: 'Si el email existe en nuestro sistema, recibirás instrucciones para restablecer tu contraseña',
      // En desarrollo, incluimos el token en la respuesta
      // En producción, esto NO debería estar aquí
      ...(process.env.NODE_ENV === 'development' && { token })
    })
  } catch (error) {
    console.error('Error al solicitar recuperación de contraseña:', error)
    return NextResponse.json(
      { success: false, error: 'Error al procesar la solicitud' },
      { status: 500 }
    )
  }
}
