import { NextRequest, NextResponse } from 'next/server'
import { ProductoModel } from '@/lib/database/models'

/**
 * GET /api/productos/buscar
 * Buscar productos por código, marca, modelo, año, o descripción
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const query = searchParams.get('q') || ''
    const limit = parseInt(searchParams.get('limit') || '50')

    if (!query.trim()) {
      return NextResponse.json(
        {
          success: false,
          error: 'Debe proporcionar un término de búsqueda'
        },
        { status: 400 }
      )
    }

    // Buscar productos usando el método obtenerConStock con filtro de búsqueda
    const productos = await ProductoModel.obtenerConStock({
      busqueda: query
    }, limit)

    return NextResponse.json({
      success: true,
      data: productos
    })

  } catch (error) {
    console.error('Error al buscar productos:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error interno del servidor'
      },
      { status: 500 }
    )
  }
}
