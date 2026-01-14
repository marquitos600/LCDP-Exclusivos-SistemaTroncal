import { NextRequest, NextResponse } from 'next/server'
import { ReservaModel } from '@/lib/database/models'

/**
 * GET /api/reservas/[id]
 * Obtener una reserva por ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const reserva = await ReservaModel.obtenerPorId(params.id)

    if (!reserva) {
      return NextResponse.json(
        {
          success: false,
          error: 'Reserva no encontrada',
          message: `No se encontró una reserva con ID: ${params.id}`
        },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: reserva
    })
  } catch (error) {
    console.error('Error al obtener reserva:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error al obtener reserva',
        message: error instanceof Error ? error.message : 'Error desconocido'
      },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/reservas/[id]
 * Actualizar el estado de una reserva
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()

    // Validar estado
    const estadosValidos = ['pendiente', 'confirmada', 'vencida', 'cancelada']
    if (!body.estado || !estadosValidos.includes(body.estado)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Estado inválido',
          message: `El estado debe ser uno de: ${estadosValidos.join(', ')}`
        },
        { status: 400 }
      )
    }

    // Actualizar el estado
    const reserva = await ReservaModel.actualizarEstado(
      params.id,
      body.estado,
      body.motivo_cancelacion
    )

    if (!reserva) {
      return NextResponse.json(
        {
          success: false,
          error: 'Reserva no encontrada',
          message: `No se encontró una reserva con ID: ${params.id}`
        },
        { status: 404 }
      )
    }

    // Obtener la reserva completa con detalles
    const reservaCompleta = await ReservaModel.obtenerPorId(params.id)

    return NextResponse.json({
      success: true,
      data: reservaCompleta,
      message: `Reserva ${body.estado === 'confirmada' ? 'confirmada' : body.estado === 'cancelada' ? 'cancelada' : 'actualizada'} exitosamente`
    })
  } catch (error) {
    console.error('Error al actualizar reserva:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error al actualizar reserva',
        message: error instanceof Error ? error.message : 'Error desconocido'
      },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/reservas/[id]
 * Eliminar una reserva (solo si está cancelada o vencida)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const reserva = await ReservaModel.eliminar(params.id)

    if (!reserva) {
      return NextResponse.json(
        {
          success: false,
          error: 'No se pudo eliminar',
          message: 'Solo se pueden eliminar reservas canceladas o vencidas'
        },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Reserva eliminada exitosamente'
    })
  } catch (error) {
    console.error('Error al eliminar reserva:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error al eliminar reserva',
        message: error instanceof Error ? error.message : 'Error desconocido'
      },
      { status: 500 }
    )
  }
}
