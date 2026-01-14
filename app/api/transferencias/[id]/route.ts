import { NextRequest, NextResponse } from 'next/server'
import { TransferenciaModel } from '@/lib/database/models'

// GET /api/transferencias/[id] - Obtener una transferencia por ID
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const transferencia = await TransferenciaModel.obtenerPorId(params.id)

    if (!transferencia) {
      return NextResponse.json(
        { success: false, error: 'Transferencia no encontrada' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: transferencia
    })

  } catch (error) {
    console.error('Error al obtener transferencia:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error interno del servidor'
      },
      { status: 500 }
    )
  }
}

// PATCH /api/transferencias/[id] - Actualizar estado de transferencia
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const { accion, motivo_cancelacion } = body

    let resultado

    switch (accion) {
      case 'iniciar':
        resultado = await TransferenciaModel.iniciarTransferencia(params.id)
        break

      case 'completar':
        resultado = await TransferenciaModel.completarTransferencia(params.id)
        break

      case 'cancelar':
        resultado = await TransferenciaModel.cancelarTransferencia(params.id, motivo_cancelacion)
        break

      default:
        return NextResponse.json(
          { success: false, error: 'Acción no válida. Acciones disponibles: iniciar, completar, cancelar' },
          { status: 400 }
        )
    }

    // Obtener transferencia completa actualizada
    const transferenciaActualizada = await TransferenciaModel.obtenerPorId(params.id)

    return NextResponse.json({
      success: true,
      data: transferenciaActualizada,
      message: `Transferencia ${accion === 'iniciar' ? 'iniciada' : accion === 'completar' ? 'completada' : 'cancelada'} exitosamente`
    })

  } catch (error: any) {
    console.error('Error al actualizar transferencia:', error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Error interno del servidor'
      },
      { status: 500 }
    )
  }
}
