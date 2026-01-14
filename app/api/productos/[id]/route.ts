import { NextRequest, NextResponse } from 'next/server'
import { ProductoModel } from '@/lib/database/models'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const producto = await ProductoModel.obtenerPorId(params.id)

    if (!producto) {
      return NextResponse.json(
        {
          success: false,
          error: 'Producto no encontrado'
        },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: producto
    })

  } catch (error) {
    console.error('Error al obtener producto:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error interno del servidor'
      },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const { precio } = body

    if (precio === undefined || precio === null) {
      return NextResponse.json(
        {
          success: false,
          error: 'El precio es requerido'
        },
        { status: 400 }
      )
    }

    if (typeof precio !== 'number' || precio <= 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'El precio debe ser un número mayor a 0'
        },
        { status: 400 }
      )
    }

    const producto = await ProductoModel.obtenerPorId(params.id)

    if (!producto) {
      return NextResponse.json(
        {
          success: false,
          error: 'Producto no encontrado'
        },
        { status: 404 }
      )
    }

    const productoActualizado = await ProductoModel.actualizarPrecio(params.id, precio)

    return NextResponse.json({
      success: true,
      data: productoActualizado,
      message: 'Precio actualizado correctamente'
    })

  } catch (error) {
    console.error('Error al actualizar precio:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error interno del servidor'
      },
      { status: 500 }
    )
  }
}
