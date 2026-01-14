import { NextRequest, NextResponse } from 'next/server'
import { UsuarioModel } from '@/lib/database/auth-models'
import { ActualizarUsuarioDTO } from '@/lib/types/auth'
import { obtenerUsuarioDeRequest, puedeGestionarUsuarios } from '@/lib/auth/auth-helpers'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/usuarios/[id]
 * Obtener un usuario específico
 */
export async function GET(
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

    // Pueden ver: el mismo usuario o un admin
    if (usuarioActual.id !== params.id && !puedeGestionarUsuarios(usuarioActual)) {
      return NextResponse.json(
        { success: false, error: 'No tienes permisos para ver este usuario' },
        { status: 403 }
      )
    }

    const usuario = await UsuarioModel.obtenerPorId(params.id)

    if (!usuario) {
      return NextResponse.json(
        { success: false, error: 'Usuario no encontrado' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: usuario
    })

  } catch (error) {
    console.error('Error al obtener usuario:', error)
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/usuarios/[id]
 * Actualizar un usuario
 */
export async function PUT(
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

    const body: ActualizarUsuarioDTO = await request.json()

    // Solo admin puede cambiar rol y activo
    if ((body.rol || body.activo !== undefined) && !puedeGestionarUsuarios(usuarioActual)) {
      return NextResponse.json(
        { success: false, error: 'No tienes permisos para cambiar rol o estado' },
        { status: 403 }
      )
    }

    // Un usuario puede editar su propio perfil (excepto rol y activo)
    if (usuarioActual.id === params.id) {
      // Eliminar campos que no pueden cambiar ellos mismos
      delete body.rol
      delete body.activo
    } else if (!puedeGestionarUsuarios(usuarioActual)) {
      // Si no es su perfil y no es admin, no puede editar
      return NextResponse.json(
        { success: false, error: 'No tienes permisos para editar este usuario' },
        { status: 403 }
      )
    }

    // Verificar que el email no esté en uso por otro usuario
    if (body.email) {
      const usuarioConEmail = await UsuarioModel.obtenerPorEmail(body.email)
      if (usuarioConEmail && usuarioConEmail.id !== params.id) {
        return NextResponse.json(
          { success: false, error: 'El email ya está en uso' },
          { status: 400 }
        )
      }
    }

    const usuarioActualizado = await UsuarioModel.actualizar(params.id, body)

    return NextResponse.json({
      success: true,
      data: usuarioActualizado,
      mensaje: 'Usuario actualizado exitosamente'
    })

  } catch (error) {
    console.error('Error al actualizar usuario:', error)
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/usuarios/[id]
 * Eliminar (desactivar) un usuario (solo admin)
 */
export async function DELETE(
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

    if (!puedeGestionarUsuarios(usuarioActual)) {
      return NextResponse.json(
        { success: false, error: 'No tienes permisos para eliminar usuarios' },
        { status: 403 }
      )
    }

    // No se puede eliminar a sí mismo
    if (usuarioActual.id === params.id) {
      return NextResponse.json(
        { success: false, error: 'No puedes eliminarte a ti mismo' },
        { status: 400 }
      )
    }

    await UsuarioModel.eliminar(params.id)

    return NextResponse.json({
      success: true,
      mensaje: 'Usuario desactivado exitosamente'
    })

  } catch (error) {
    console.error('Error al eliminar usuario:', error)
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
