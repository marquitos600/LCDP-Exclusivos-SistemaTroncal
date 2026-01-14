import { Pool } from 'pg'

// Configuración optimizada para Vercel
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? {
    rejectUnauthorized: false
  } : false,
  // Configuración para Vercel Serverless
  max: 1, // Máximo de conexiones para Serverless
  idleTimeoutMillis: 0, // Cerrar conexiones idle inmediatamente
  connectionTimeoutMillis: 10000, // Timeout de conexión
})

// Manejar errores del pool
pool.on('error', (err) => {
  console.error('Error inesperado en el pool de BD:', err)
})

export default pool