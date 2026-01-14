import { NextRequest, NextResponse } from 'next/server'
import { MovimientoStockModel } from '@/lib/database/models'
import { FiltrosMovimientos } from '@/lib/types/stock'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const filtros: FiltrosMovimientos = {
      producto_id: searchParams.get('producto_id') || undefined,
      almacen_id: searchParams.get('almacen_id') || undefined,
      tipo_movimiento: searchParams.get('tipo') as any || undefined,
      fecha_desde: searchParams.get('fecha_desde') ? new Date(searchParams.get('fecha_desde')!) : undefined,
      fecha_hasta: searchParams.get('fecha_hasta') ? new Date(searchParams.get('fecha_hasta')!) : undefined,
      usuario: searchParams.get('usuario') || undefined,
      referencia: searchParams.get('referencia') || undefined
    }

    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    const movimientos = await MovimientoStockModel.obtenerConDetalles(filtros, limit, offset)

    return NextResponse.json({
      success: true,
      data: movimientos,
      pagination: {
        limit,
        offset,
        total: movimientos.length
      }
    })

  } catch (error) {
    console.error('Error al obtener movimientos:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error interno del servidor'
      },
      { status: 500 }
    )
  }
}
