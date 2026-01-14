import { NextRequest, NextResponse } from 'next/server'
import { PermisoModel } from '@/lib/database/auth-models'
import { obtenerUsuarioDeRequest } from '@/lib/auth/auth-helpers'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// GET - Obtener todos los permisos
export async function GET(request: NextRequest) {
  try {
    const usuarioActual = await obtenerUsuarioDeRequest(request)

    // Verificar que el usuario es administrador
    if (!usuarioActual || usuarioActual.rol !== 'administrador') {
      return NextResponse.json(
        { success: false, error: 'No tienes permisos para realizar esta acción' },
        { status: 403 }
      )
    }

    const permisos = await PermisoModel.obtenerTodos()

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

// PUT - Actualizar permisos
export async function PUT(request: NextRequest) {
  try {
    const usuarioActual = await obtenerUsuarioDeRequest(request)

    // Verificar que el usuario es administrador
    if (!usuarioActual || usuarioActual.rol !== 'administrador') {
      return NextResponse.json(
        { success: false, error: 'No tienes permisos para realizar esta acción' },
        { status: 403 }
      )
    }

    const { permisos } = await request.json()

    if (!Array.isArray(permisos)) {
      return NextResponse.json(
        { success: false, error: 'Formato de permisos inválido' },
        { status: 400 }
      )
    }

    // Actualizar cada permiso
    for (const permiso of permisos) {
      const { id, rol, pagina, puede_ver, puede_crear, puede_editar, puede_eliminar } = permiso

      // Si el ID es temporal (nuevo permiso), crear uno nuevo
      if (id.startsWith('temp-')) {
        await PermisoModel.actualizar(rol, pagina, {
          puede_ver,
          puede_crear,
          puede_editar,
          puede_eliminar
        })
      } else {
        // Actualizar permiso existente
        await PermisoModel.actualizar(rol, pagina, {
          puede_ver,
          puede_crear,
          puede_editar,
          puede_eliminar
        })
      }
    }

    // Obtener permisos actualizados
    const permisosActualizados = await PermisoModel.obtenerTodos()

    return NextResponse.json({
      success: true,
      mensaje: 'Permisos actualizados exitosamente',
      data: permisosActualizados
    })
  } catch (error) {
    console.error('Error al actualizar permisos:', error)
    return NextResponse.json(
      { success: false, error: 'Error al actualizar permisos' },
      { status: 500 }
    )
  }
}
