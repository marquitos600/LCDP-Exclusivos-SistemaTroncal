import { NextRequest, NextResponse } from 'next/server'
import { PedidoModel } from '@/lib/database/models'
import { CrearPedidoDTO, FiltrosPedidos } from '@/lib/types/stock'

/**
 * GET /api/pedidos
 * Obtener todos los pedidos con filtros opcionales
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams

    const filtros: FiltrosPedidos = {
      estado: searchParams.get('estado') as any || undefined,
      cliente_nombre: searchParams.get('cliente_nombre') || undefined,
      cliente_telefono: searchParams.get('cliente_telefono') || undefined,
      fecha_desde: searchParams.get('fecha_desde') ? new Date(searchParams.get('fecha_desde')!) : undefined,
      fecha_hasta: searchParams.get('fecha_hasta') ? new Date(searchParams.get('fecha_hasta')!) : undefined,
    }

    const pedidos = await PedidoModel.obtener(filtros)

    return NextResponse.json({
      success: true,
      data: pedidos
    })

  } catch (error) {
    console.error('Error al obtener pedidos:', error)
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
 * POST /api/pedidos
 * Crear un nuevo pedido
 */
export async function POST(request: NextRequest) {
  try {
    const body: CrearPedidoDTO = await request.json()

    // Validaciones
    if (!body.cliente_nombre || body.cliente_nombre.trim() === '') {
      return NextResponse.json(
        {
          success: false,
          error: 'El nombre del cliente es requerido'
        },
        { status: 400 }
      )
    }

    if (!body.cliente_telefono || body.cliente_telefono.trim() === '') {
      return NextResponse.json(
        {
          success: false,
          error: 'El teléfono del cliente es requerido'
        },
        { status: 400 }
      )
    }

    if (!body.detalles || body.detalles.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Debe agregar al menos una línea al pedido'
        },
        { status: 400 }
      )
    }

    if (body.detalles.length > 14) {
      return NextResponse.json(
        {
          success: false,
          error: 'Un pedido no puede tener más de 14 líneas'
        },
        { status: 400 }
      )
    }

    // Validar cada línea
    for (const detalle of body.detalles) {
      if (!detalle.producto_id) {
        return NextResponse.json(
          {
            success: false,
            error: 'Cada línea debe tener un producto seleccionado'
          },
          { status: 400 }
        )
      }

      if (!detalle.cantidad || detalle.cantidad <= 0) {
        return NextResponse.json(
          {
            success: false,
            error: 'La cantidad debe ser mayor a 0'
          },
          { status: 400 }
        )
      }

      if (!detalle.precio_unitario || detalle.precio_unitario < 0) {
        return NextResponse.json(
          {
            success: false,
            error: 'El precio unitario debe ser mayor o igual a 0'
          },
          { status: 400 }
        )
      }
    }

    // Crear el pedido
    const pedido = await PedidoModel.crear(body)

    // Obtener el pedido completo con detalles
    const pedidoCompleto = await PedidoModel.obtenerPorId(pedido.id)

    return NextResponse.json(
      {
        success: true,
        data: pedidoCompleto,
        message: 'Pedido creado exitosamente'
      },
      { status: 201 }
    )

  } catch (error) {
    console.error('Error al crear pedido:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Error interno del servidor'
      },
      { status: 500 }
    )
  }
}
