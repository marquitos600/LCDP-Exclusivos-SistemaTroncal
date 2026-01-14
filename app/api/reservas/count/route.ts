import { NextRequest, NextResponse } from 'next/server'
import { ReservaModel } from '@/lib/database/models'

/**
 * GET /api/reservas/count
 * Obtener conteo de reservas activas
 */
export async function GET(request: NextRequest) {
  try {
    // Marcar vencidas antes de contar
    await ReservaModel.marcarVencidas()

    // Obtener reservas activas (pendientes y confirmadas)
    const reservasPendientes = await ReservaModel.obtener({ estado: 'pendiente' })
    const reservasConfirmadas = await ReservaModel.obtener({ estado: 'confirmada' })

    const total = reservasPendientes.length + reservasConfirmadas.length

    return NextResponse.json({
      success: true,
      data: {
        total,
        pendientes: reservasPendientes.length,
        confirmadas: reservasConfirmadas.length
      }
    })
  } catch (error) {
    console.error('Error al contar reservas:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error al contar reservas'
      },
      { status: 500 }
    )
  }
}
