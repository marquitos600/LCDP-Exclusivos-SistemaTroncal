import { NextRequest, NextResponse } from 'next/server'
import { ProductoModel } from '@/lib/database/models'
import { FiltrosStock } from '@/lib/types/stock'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const filtros: FiltrosStock = {
      almacen_id: searchParams.get('almacen_id') || undefined,
      tipo_producto: searchParams.get('tipo') as any || undefined,
      tipo_pieza: searchParams.get('tipo_pieza') || undefined,
      codigo_fabrica: searchParams.get('codigo_fabrica') || undefined,
      calidad: searchParams.get('calidad') ? parseInt(searchParams.get('calidad')!) : undefined,
      vehiculo: searchParams.get('vehiculo') as any || undefined,
      marca: searchParams.get('marca') || undefined,
      busqueda: searchParams.get('q') || undefined,
      stock_bajo: searchParams.get('stock_bajo') === 'true'
    }

    const incluirStock = searchParams.get('incluir_stock') === 'true'
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = (page - 1) * limit

    // Parámetros de ordenamiento
    const sortBy = searchParams.get('sort_by') || undefined
    const sortOrder = (searchParams.get('sort_order') || 'asc') as 'asc' | 'desc'

    let productos
    let total

    if (incluirStock) {
      productos = await ProductoModel.obtenerConStock(filtros, limit, offset, sortBy, sortOrder)
      total = await ProductoModel.contarConStock(filtros)
    } else {
      productos = await ProductoModel.obtenerTodos(filtros, limit, offset, sortBy, sortOrder)
      total = await ProductoModel.contarTodos(filtros)
    }

    return NextResponse.json({
      success: true,
      data: productos,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })

  } catch (error) {
    console.error('Error al obtener productos:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error interno del servidor'
      },
      { status: 500 }
    )
  }
}
