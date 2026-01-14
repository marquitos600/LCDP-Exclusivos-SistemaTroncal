import { NextResponse } from 'next/server'
import { AlmacenModel } from '@/lib/database/models'

export async function GET() {
  try {
    const almacenes = await AlmacenModel.obtenerTodos()

    return NextResponse.json({
      success: true,
      data: almacenes
    })

  } catch (error) {
    console.error('Error al obtener almacenes:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error interno del servidor'
      },
      { status: 500 }
    )
  }
}
