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

async function crearTablaPedidos() {
  const client = await pool.connect()

  try {
    console.log('=== Creando tablas del sistema de pedidos ===\n')

    // Leer el archivo SQL de migración
    const migrationPath = path.join(__dirname, 'migrations', 'crear-tabla-pedidos.sql')
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8')

    // Ejecutar la migración
    await client.query(migrationSQL)

    console.log('✓ Tabla "pedidos" creada exitosamente')
    console.log('✓ Tabla "pedidos_detalle" creada exitosamente')
    console.log('✓ Índices creados')
    console.log('✓ Triggers configurados')
    console.log('✓ Función generar_numero_pedido() creada')
    console.log('✓ Función actualizar_total_pedido() creada')
    console.log('✓ Función verificar_max_lineas_pedido() creada')
    console.log('✓ Constraint de máximo 14 líneas aplicada')

    // Verificar que las tablas existen
    const checkTables = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_name IN ('pedidos', 'pedidos_detalle')
      ORDER BY table_name
    `)

    if (checkTables.rows.length === 2) {
      console.log('\n✅ Migración completada con éxito')

      // Mostrar estructura de la tabla pedidos
      const columnsPedidos = await client.query(`
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_name = 'pedidos'
        ORDER BY ordinal_position
      `)

      console.log('\n📋 Estructura de la tabla "pedidos":')
      console.log('─'.repeat(80))
      columnsPedidos.rows.forEach(col => {
        console.log(`${col.column_name.padEnd(30)} | ${col.data_type.padEnd(20)} | ${col.is_nullable === 'NO' ? 'NOT NULL' : 'NULL'}`)
      })
      console.log('─'.repeat(80))

      // Mostrar estructura de la tabla pedidos_detalle
      const columnsDetalle = await client.query(`
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_name = 'pedidos_detalle'
        ORDER BY ordinal_position
      `)

      console.log('\n📋 Estructura de la tabla "pedidos_detalle":')
      console.log('─'.repeat(80))
      columnsDetalle.rows.forEach(col => {
        console.log(`${col.column_name.padEnd(30)} | ${col.data_type.padEnd(20)} | ${col.is_nullable === 'NO' ? 'NOT NULL' : 'NULL'}`)
      })
      console.log('─'.repeat(80))
    } else {
      console.log('\n❌ Error: Las tablas no se crearon correctamente')
    }

  } catch (error) {
    console.error('\n❌ Error al crear tablas de pedidos:', error.message)
    throw error
  } finally {
    client.release()
    await pool.end()
  }
}

crearTablaPedidos()
