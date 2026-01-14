import { NextRequest, NextResponse } from 'next/server'
import { UsuarioModel } from '@/lib/database/auth-models'
import { CambiarPasswordDTO } from '@/lib/types/auth'
import { obtenerUsuarioDeRequest, puedeGestionarUsuarios } from '@/lib/auth/auth-helpers'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * POST /api/usuarios/[id]/cambiar-password
 * Cambiar contraseña de un usuario
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const usuarioActual = await obtenerUsuarioDeRequest(request)

    if (!usuarioActual) {
      return NextResponse.json(
        { success: false, error: 'No autenticado' },
        { status: 401 }
      )
    }

    const body: CambiarPasswordDTO = await request.json()

    // Validaciones
    if (!body.password_nueva || body.password_nueva.length < 6) {
      return NextResponse.json(
        { success: false, error: 'La contraseña debe tener al menos 6 caracteres' },
        { status: 400 }
      )
    }

    if (body.password_nueva !== body.confirmar_password) {
      return NextResponse.json(
        { success: false, error: 'Las contraseñas no coinciden' },
        { status: 400 }
      )
    }

    // Si el usuario cambia su propia contraseña, debe proporcionar la contraseña actual
    if (usuarioActual.id === params.id) {
      if (!body.password_actual) {
        return NextResponse.json(
          { success: false, error: 'Debes proporcionar tu contraseña actual' },
          { status: 400 }
        )
      }

      // Verificar contraseña actual
      const usuarioConPassword = await UsuarioModel.obtenerPorEmail(usuarioActual.email)
      if (!usuarioConPassword) {
        return NextResponse.json(
          { success: false, error: 'Usuario no encontrado' },
          { status: 404 }
        )
      }

      const passwordValida = await UsuarioModel.verificarPassword(
        body.password_actual,
        usuarioConPassword.password_hash
      )

      if (!passwordValida) {
        return NextResponse.json(
          { success: false, error: 'Contraseña actual incorrecta' },
          { status: 401 }
        )
      }
    } else if (!puedeGestionarUsuarios(usuarioActual)) {
      // Si intenta cambiar la contraseña de otro usuario y no es admin
      return NextResponse.json(
        { success: false, error: 'No tienes permisos para cambiar la contraseña de otro usuario' },
        { status: 403 }
      )
    }

    // Cambiar contraseña
    await UsuarioModel.cambiarPassword(params.id, body.password_nueva)

    return NextResponse.json({
      success: true,
      mensaje: 'Contraseña cambiada exitosamente'
    })

  } catch (error) {
    console.error('Error al cambiar contraseña:', error)
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
