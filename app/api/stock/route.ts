import { NextRequest, NextResponse } from 'next/server'
import { StockModel, OperacionesStock } from '@/lib/database/models'
import { OperacionStock } from '@/lib/types/stock'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const producto_id = searchParams.get('producto_id')

    if (!producto_id) {
      return NextResponse.json(
        {
          success: false,
          error: 'Se requiere producto_id'
        },
        { status: 400 }
      )
    }

    const stock = await StockModel.obtenerPorProducto(producto_id)

    return NextResponse.json({
      success: true,
      data: stock
    })

  } catch (error) {
    console.error('Error al obtener stock:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error interno del servidor'
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const operacion: OperacionStock = body

    // Validar la operación
    const validacion = await OperacionesStock.validarOperacion(operacion)
    if (!validacion.valido) {
      return NextResponse.json(
        {
          success: false,
          error: 'Operación inválida',
          errores: validacion.errores
        },
        { status: 400 }
      )
    }

    // Ejecutar la operación
    const movimiento = await OperacionesStock.ejecutarOperacion(operacion)

    return NextResponse.json({
      success: true,
      data: movimiento,
      message: 'Operación ejecutada exitosamente'
    })

  } catch (error) {
    console.error('Error al ejecutar operación de stock:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error interno del servidor'
      },
      { status: 500 }
    )
  }
}
