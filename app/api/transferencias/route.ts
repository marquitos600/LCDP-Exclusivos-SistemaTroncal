import { NextRequest, NextResponse } from 'next/server'
import { TransferenciaModel } from '@/lib/database/models'

// GET /api/transferencias - Obtener todas las transferencias con filtros
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const filtros = {
      estado: searchParams.get('estado') || undefined,
      almacen_origen_id: searchParams.get('almacen_origen_id') || undefined,
      almacen_destino_id: searchParams.get('almacen_destino_id') || undefined,
      producto_id: searchParams.get('producto_id') || undefined,
      solicitante: searchParams.get('solicitante') || undefined,
    }

    const transferencias = await TransferenciaModel.obtener(filtros)

    return NextResponse.json({
      success: true,
      data: transferencias
    })

  } catch (error) {
    console.error('Error al obtener transferencias:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error interno del servidor'
      },
      { status: 500 }
    )
  }
}

// POST /api/transferencias - Crear nueva transferencia
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validaciones
    if (!body.producto_id) {
      return NextResponse.json(
        { success: false, error: 'El producto es requerido' },
        { status: 400 }
      )
    }

    if (!body.almacen_origen_id) {
      return NextResponse.json(
        { success: false, error: 'El almacén de origen es requerido' },
        { status: 400 }
      )
    }

    if (!body.almacen_destino_id) {
      return NextResponse.json(
        { success: false, error: 'El almacén de destino es requerido' },
        { status: 400 }
      )
    }

    if (!body.cantidad || body.cantidad <= 0) {
      return NextResponse.json(
        { success: false, error: 'La cantidad debe ser mayor a 0' },
        { status: 400 }
      )
    }

    if (body.almacen_origen_id === body.almacen_destino_id) {
      return NextResponse.json(
        { success: false, error: 'Los almacenes de origen y destino deben ser diferentes' },
        { status: 400 }
      )
    }

    // Crear transferencia
    const transferencia = await TransferenciaModel.crear({
      producto_id: body.producto_id,
      almacen_origen_id: body.almacen_origen_id,
      almacen_destino_id: body.almacen_destino_id,
      cantidad: body.cantidad,
      motivo: body.motivo,
      notas: body.notas,
      solicitante: body.solicitante || 'Usuario Sistema'
    })

    // Obtener transferencia completa con detalles
    const transferenciaCompleta = await TransferenciaModel.obtenerPorId(transferencia.id)

    return NextResponse.json({
      success: true,
      data: transferenciaCompleta,
      message: 'Transferencia creada exitosamente'
    }, { status: 201 })

  } catch (error: any) {
    console.error('Error al crear transferencia:', error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Error interno del servidor'
      },
      { status: 500 }
    )
  }
}
