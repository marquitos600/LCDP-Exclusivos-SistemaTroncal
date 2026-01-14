import { NextRequest, NextResponse } from 'next/server'
import { ReservaModel } from '@/lib/database/models'

/**
 * GET /api/reservas
 * Obtener todas las reservas con filtros opcionales
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams

    const filtros = {
      estado: searchParams.get('estado') || undefined,
      almacen_id: searchParams.get('almacen_id') || undefined,
      vendedor: searchParams.get('vendedor') || undefined,
      cliente_telefono: searchParams.get('cliente_telefono') || undefined,
      incluir_vencidas: searchParams.get('incluir_vencidas') === 'true'
    }

    // Primero marcar las vencidas automáticamente
    await ReservaModel.marcarVencidas()

    // Luego obtener las reservas con los filtros
    const reservas = await ReservaModel.obtener(filtros)

    return NextResponse.json({
      success: true,
      data: reservas,
      total: reservas.length
    })
  } catch (error) {
    console.error('Error al obtener reservas:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error al obtener reservas',
        message: error instanceof Error ? error.message : 'Error desconocido'
      },
      { status: 500 }
    )
  }
}

/**
 * POST /api/reservas
 * Crear una nueva reserva
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validar datos requeridos
    if (!body.producto_id || !body.almacen_id || !body.cantidad || !body.cliente_nombre || !body.cliente_telefono || !body.vendedor) {
      return NextResponse.json(
        {
          success: false,
          error: 'Faltan datos requeridos',
          message: 'Se requieren: producto_id, almacen_id, cantidad, cliente_nombre, cliente_telefono, vendedor'
        },
        { status: 400 }
      )
    }

    // Validar que la cantidad sea positiva
    if (body.cantidad <= 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Cantidad inválida',
          message: 'La cantidad debe ser mayor a 0'
        },
        { status: 400 }
      )
    }

    // Crear la reserva
    const reserva = await ReservaModel.crear({
      producto_id: body.producto_id,
      almacen_id: body.almacen_id,
      cantidad: body.cantidad,
      cliente_nombre: body.cliente_nombre,
      cliente_telefono: body.cliente_telefono,
      cliente_email: body.cliente_email,
      vendedor: body.vendedor,
      horas_vigencia: body.horas_vigencia || 48,
      notas: body.notas
    })

    // Obtener la reserva completa con detalles
    const reservaCompleta = await ReservaModel.obtenerPorId(reserva.id)

    return NextResponse.json(
      {
        success: true,
        data: reservaCompleta,
        message: 'Reserva creada exitosamente'
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Error al crear reserva:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error al crear reserva',
        message: error instanceof Error ? error.message : 'Error desconocido'
      },
      { status: 500 }
    )
  }
}
