import { NextRequest, NextResponse } from 'next/server'
import { UsuarioModel } from '@/lib/database/auth-models'
import { CrearUsuarioDTO, FiltrosUsuarios } from '@/lib/types/auth'
import { obtenerUsuarioDeRequest, puedeGestionarUsuarios } from '@/lib/auth/auth-helpers'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /api/usuarios
 * Obtener lista de usuarios (solo admin)
 */
export async function GET(request: NextRequest) {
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
        { success: false, error: 'No tienes permisos para gestionar usuarios' },
        { status: 403 }
      )
    }

    const searchParams = request.nextUrl.searchParams

    const filtros: FiltrosUsuarios = {
      rol: searchParams.get('rol') as any || undefined,
      activo: searchParams.get('activo') === 'true' ? true : searchParams.get('activo') === 'false' ? false : undefined,
      busqueda: searchParams.get('busqueda') || undefined,
      nombre_sucursal: searchParams.get('nombre_sucursal') || undefined
    }

    const usuarios = await UsuarioModel.obtener(filtros)

    return NextResponse.json({
      success: true,
      data: usuarios
    })

  } catch (error) {
    console.error('Error al obtener usuarios:', error)
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/usuarios
 * Crear un nuevo usuario (solo admin)
 */
export async function POST(request: NextRequest) {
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
        { success: false, error: 'No tienes permisos para crear usuarios' },
        { status: 403 }
      )
    }

    const body: CrearUsuarioDTO = await request.json()

    // Validaciones
    if (!body.email || !body.email.trim()) {
      return NextResponse.json(
        { success: false, error: 'El email es requerido' },
        { status: 400 }
      )
    }

    if (!body.password || body.password.length < 6) {
      return NextResponse.json(
        { success: false, error: 'La contraseña debe tener al menos 6 caracteres' },
        { status: 400 }
      )
    }

    if (!body.nombre || !body.nombre.trim()) {
      return NextResponse.json(
        { success: false, error: 'El nombre es requerido' },
        { status: 400 }
      )
    }

    if (!body.apellido || !body.apellido.trim()) {
      return NextResponse.json(
        { success: false, error: 'El apellido es requerido' },
        { status: 400 }
      )
    }

    if (!body.rol) {
      return NextResponse.json(
        { success: false, error: 'El rol es requerido' },
        { status: 400 }
      )
    }

    // Verificar que el email no esté en uso
    const usuarioExistente = await UsuarioModel.obtenerPorEmail(body.email)
    if (usuarioExistente) {
      return NextResponse.json(
        { success: false, error: 'El email ya está en uso' },
        { status: 400 }
      )
    }

    // Crear usuario
    const nuevoUsuario = await UsuarioModel.crear(body)

    return NextResponse.json(
      {
        success: true,
        data: nuevoUsuario,
        mensaje: 'Usuario creado exitosamente'
      },
      { status: 201 }
    )

  } catch (error) {
    console.error('Error al crear usuario:', error)
    return NextResponse.json(
      { success: false, error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
