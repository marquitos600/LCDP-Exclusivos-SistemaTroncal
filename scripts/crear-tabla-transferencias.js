const { Pool } = require('pg')
const fs = require('fs')
const path = require('path')

// Leer DATABASE_URL del .env
const envPath = path.join(__dirname, '..', '.env')
const envContent = fs.readFileSync(envPath, 'utf8')
const dbUrlMatch = envContent.match(/DATABASE_URL\s*=\s*(.+)/)
const DATABASE_URL = dbUrlMatch ? dbUrlMatch[1].trim() : null

if (!DATABASE_URL) {
  throw new Error('DATABASE_URL no encontrada en .env')
}

const pool = new Pool({
  connectionString: DATABASE_URL,
})

async function crearTablaTransferencias() {
  const client = await pool.connect()

  try {
    console.log('=== Creando tabla de transferencias ===\n')

    // Leer el archivo SQL de migración
    const migrationPath = path.join(__dirname, 'migrations', 'crear-tabla-transferencias.sql')
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8')

    // Ejecutar la migración
    await client.query(migrationSQL)

    console.log('✓ Tabla "transferencias" creada exitosamente')
    console.log('✓ Índices creados')
    console.log('✓ Trigger de updated_at configurado')
    console.log('✓ Función generar_numero_transferencia() creada')

    // Verificar que la tabla existe
    const checkTable = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_name = 'transferencias'
    `)

    if (checkTable.rows.length > 0) {
      console.log('\n✅ Migración completada con éxito')

      // Mostrar estructura de la tabla
      const columns = await client.query(`
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_name = 'transferencias'
        ORDER BY ordinal_position
      `)

      console.log('\n📋 Estructura de la tabla "transferencias":')
      console.log('─'.repeat(80))
      columns.rows.forEach(col => {
        console.log(`${col.column_name.padEnd(30)} | ${col.data_type.padEnd(20)} | ${col.is_nullable === 'NO' ? 'NOT NULL' : 'NULL'}`)
      })
      console.log('─'.repeat(80))
    } else {
      console.log('\n❌ Error: La tabla no se creó correctamente')
    }

  } catch (error) {
    console.error('\n❌ Error al crear tabla de transferencias:', error.message)
    throw error
  } finally {
    client.release()
    await pool.end()
  }
}

crearTablaTransferencias()
