import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/database/connection'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  console.log('[HEALTH] Health check request received')

  try {
    // Verificar conexión a la base de datos
    console.log('[HEALTH] Testing database connection...')
    const result = await pool.query('SELECT NOW()')
    console.log('[HEALTH] Database connection successful')

    return NextResponse.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      database: {
        connected: true,
        timestamp: result.rows[0].now
      },
      environment: {
        nodeEnv: process.env.NODE_ENV,
        hasDatabaseUrl: !!process.env.DATABASE_URL
      }
    })
  } catch (error) {
    console.error('[HEALTH] Health check failed:', error)

    return NextResponse.json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      database: {
        connected: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      environment: {
        nodeEnv: process.env.NODE_ENV,
        hasDatabaseUrl: !!process.env.DATABASE_URL
      }
    }, { status: 500 })
  }
}
