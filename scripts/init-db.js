const { Pool } = require('pg')
const fs = require('fs')
const path = require('path')

async function initializeDatabase() {
  console.log('🚀 Inicializando base de datos...')

  // Configurar conexión
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres.nbxkjhxuwkprymbtdtae:vtOAR4Y7UlSA0xvw@aws-1-sa-east-1.pooler.supabase.com:6543/postgres',
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  })

  try {
    // Leer archivo de migraciones
    const migrationsPath = path.join(__dirname, '..', 'lib', 'database', 'migrations.sql')
    const migrations = fs.readFileSync(migrationsPath, 'utf8')

    // Ejecutar migraciones
    console.log('📋 Ejecutando migraciones...')
    await pool.query(migrations)

    console.log('✅ Base de datos inicializada correctamente')
    console.log('')
    console.log('📊 Datos de ejemplo creados:')
    console.log('   • 2 almacenes (Depósito Central y Local Centro)')
    console.log('   • 5 productos de parabrisas con especificaciones')
    console.log('   • Stock inicial distribuido entre almacenes')
    console.log('')
    console.log('🎯 Puedes comenzar a usar la aplicación')

  } catch (error) {
    console.error('❌ Error al inicializar la base de datos:', error)
    process.exit(1)
  } finally {
    await pool.end()
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  initializeDatabase()
}

module.exports = { initializeDatabase }
