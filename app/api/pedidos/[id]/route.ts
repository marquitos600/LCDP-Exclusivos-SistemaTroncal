import { NextRequest, NextResponse } from 'next/server'
import { PedidoModel } from '@/lib/database/models'

/**
 * GET /api/pedidos/[id]
 * Obtener un pedido específico con todos sus detalles
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const pedido = await PedidoModel.obtenerPorId(params.id)

    if (!pedido) {
      return NextResponse.json(
        {
          success: false,
          error: 'Pedido no encontrado'
        },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: pedido
    })

  } catch (error) {
    console.error('Error al obtener pedido:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error interno del servidor'
      },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/pedidos/[id]
 * Actualizar el estado o notas de un pedido
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const { estado, notas } = body

    let resultado

    if (estado) {
      // Validar estado
      const estadosValidos = ['borrador', 'enviado', 'confirmado', 'cancelado']
      if (!estadosValidos.includes(estado)) {
        return NextResponse.json(
          {
            success: false,
            error: 'Estado inválido'
          },
          { status: 400 }
        )
      }

      resultado = await PedidoModel.actualizarEstado(params.id, estado)
    } else if (notas !== undefined) {
      resultado = await PedidoModel.actualizarNotas(params.id, notas)
    } else {
      return NextResponse.json(
        {
          success: false,
          error: 'Debe especificar estado o notas para actualizar'
        },
        { status: 400 }
      )
    }

    // Obtener el pedido completo actualizado
    const pedidoCompleto = await PedidoModel.obtenerPorId(params.id)

    return NextResponse.json({
      success: true,
      data: pedidoCompleto,
      message: 'Pedido actualizado exitosamente'
    })

  } catch (error) {
    console.error('Error al actualizar pedido:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Error interno del servidor'
      },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/pedidos/[id]
 * Eliminar un pedido (solo si está en estado borrador)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await PedidoModel.eliminar(params.id)

    return NextResponse.json({
      success: true,
      message: 'Pedido eliminado exitosamente'
    })

  } catch (error) {
    console.error('Error al eliminar pedido:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Solo se pueden eliminar pedidos en estado borrador'
      },
      { status: 400 }
    )
  }
}
