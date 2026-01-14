import { NextResponse } from 'next/server'
import pool from '@/lib/database/connection'

/**
 * GET /api/productos/filtros
 * Retorna todos los valores únicos disponibles para filtros
 */
export async function GET() {
  try {
    // Obtener todos los tipos de pieza únicos
    const tiposResult = await pool.query(`
      SELECT DISTINCT tipo_pieza
      FROM productos
      WHERE tipo_pieza IS NOT NULL
        AND activo = true
      ORDER BY tipo_pieza
    `)

    // Obtener todas las fábricas únicas
    const fabricasResult = await pool.query(`
      SELECT DISTINCT codigo_fabrica
      FROM productos
      WHERE codigo_fabrica IS NOT NULL
        AND activo = true
      ORDER BY codigo_fabrica
    `)

    // Obtener todas las calidades únicas
    const calidadesResult = await pool.query(`
      SELECT DISTINCT calidad
      FROM productos
      WHERE calidad IS NOT NULL
        AND activo = true
      ORDER BY calidad
    `)

    return NextResponse.json({
      success: true,
      data: {
        tipos: tiposResult.rows.map(row => row.tipo_pieza),
        fabricas: fabricasResult.rows.map(row => row.codigo_fabrica),
        calidades: calidadesResult.rows.map(row => row.calidad)
      }
    })
  } catch (error) {
    console.error('Error al obtener filtros:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Error al obtener los filtros disponibles',
        details: error instanceof Error ? error.message : 'Error desconocido'
      },
      { status: 500 }
    )
  }
}
