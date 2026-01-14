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

async function consolidarAlmacenesRapido() {
  const client = await pool.connect()

  try {
    console.log('=== PASO 1: Revisando almacenes existentes ===\n')

    const almacenesResult = await client.query(`
      SELECT
        a.id,
        a.nombre,
        a.tipo,
        a.activo,
        COUNT(DISTINCT s.producto_id) as productos_con_stock,
        COALESCE(SUM(s.cantidad), 0) as stock_total
      FROM almacenes a
      LEFT JOIN stock s ON a.id = s.almacen_id AND s.cantidad > 0
      GROUP BY a.id, a.nombre, a.tipo, a.activo
      ORDER BY a.nombre
    `)

    console.log('Almacenes actuales:')
    console.table(almacenesResult.rows)

    // Verificar si existe "Glass Depot"
    const glassDepot = almacenesResult.rows.find(a =>
      a.nombre.toLowerCase().includes('glass depot') ||
      a.nombre.toLowerCase() === 'glass depot'
    )

    let glassDepotId

    if (glassDepot) {
      console.log(`\n✓ Almacén "Glass Depot" ya existe con ID: ${glassDepot.id}`)
      glassDepotId = glassDepot.id
    } else {
      console.log('\n=== PASO 2: Creando almacén "Glass Depot" ===\n')

      const newAlmacen = await client.query(`
        INSERT INTO almacenes (nombre, tipo, activo, descripcion)
        VALUES ('Glass Depot', 'deposito', true, 'Almacén principal consolidado')
        RETURNING id, nombre
      `)

      glassDepotId = newAlmacen.rows[0].id
      console.log(`✓ Almacén "Glass Depot" creado con ID: ${glassDepotId}`)
    }

    console.log('\n=== PASO 3: Consolidando stock en Glass Depot (MODO RÁPIDO) ===\n')

    await client.query('BEGIN')

    // Usar operación masiva con INSERT ... ON CONFLICT
    const consolidarResult = await client.query(`
      -- Consolidar todo el stock en Glass Depot usando operación masiva
      INSERT INTO stock (producto_id, almacen_id, cantidad, stock_minimo)
      SELECT
        s.producto_id,
        $1 as almacen_id,
        SUM(s.cantidad) as cantidad,
        1 as stock_minimo
      FROM stock s
      WHERE s.almacen_id != $1 AND s.cantidad > 0
      GROUP BY s.producto_id
      ON CONFLICT (producto_id, almacen_id)
      DO UPDATE SET
        cantidad = stock.cantidad + EXCLUDED.cantidad,
        updated_at = NOW()
      RETURNING producto_id
    `, [glassDepotId])

    console.log(`✓ ${consolidarResult.rowCount} productos consolidados en Glass Depot`)

    await client.query('COMMIT')

    console.log('\n=== PASO 4: Eliminando almacenes vacíos y otros almacenes ===\n')

    await client.query('BEGIN')

    // Eliminar registros de stock de otros almacenes
    const deleteStockResult = await client.query(`
      DELETE FROM stock
      WHERE almacen_id != $1
      RETURNING almacen_id
    `, [glassDepotId])

    console.log(`✓ ${deleteStockResult.rowCount} registros de stock eliminados de otros almacenes`)

    // Actualizar movimientos de stock para que apunten a Glass Depot
    const updateMovimientosOrigenResult = await client.query(`
      UPDATE movimientos_stock
      SET almacen_origen_id = $1
      WHERE almacen_origen_id != $1 AND almacen_origen_id IS NOT NULL
    `, [glassDepotId])

    console.log(`✓ ${updateMovimientosOrigenResult.rowCount} movimientos origen actualizados a Glass Depot`)

    const updateMovimientosDestinoResult = await client.query(`
      UPDATE movimientos_stock
      SET almacen_destino_id = $1
      WHERE almacen_destino_id != $1 AND almacen_destino_id IS NOT NULL
    `, [glassDepotId])

    console.log(`✓ ${updateMovimientosDestinoResult.rowCount} movimientos destino actualizados a Glass Depot`)

    // Eliminar almacenes que no sean Glass Depot
    const deleteAlmacenesResult = await client.query(`
      DELETE FROM almacenes
      WHERE id != $1
      RETURNING nombre
    `, [glassDepotId])

    console.log(`✓ ${deleteAlmacenesResult.rowCount} almacenes eliminados:`)
    deleteAlmacenesResult.rows.forEach(a => console.log(`  - ${a.nombre}`))

    // Eliminar registros de stock con cantidad = 0
    const deleteEmptyStockResult = await client.query(`
      DELETE FROM stock WHERE cantidad = 0
    `)

    console.log(`✓ ${deleteEmptyStockResult.rowCount} registros de stock vacíos eliminados`)

    await client.query('COMMIT')

    console.log('\n=== PASO 5: Verificando resultado final ===\n')

    const resultadoFinal = await client.query(`
      SELECT
        a.id,
        a.nombre,
        a.tipo,
        COUNT(DISTINCT s.producto_id) as productos_con_stock,
        COALESCE(SUM(s.cantidad), 0) as stock_total
      FROM almacenes a
      LEFT JOIN stock s ON a.id = s.almacen_id AND s.cantidad > 0
      GROUP BY a.id, a.nombre, a.tipo
      ORDER BY a.nombre
    `)

    console.log('Estado final:')
    console.table(resultadoFinal.rows)

    console.log('\n✅ Consolidación completada exitosamente!')

  } catch (error) {
    await client.query('ROLLBACK')
    console.error('\n❌ Error durante la consolidación:', error)
    throw error
  } finally {
    client.release()
    await pool.end()
  }
}

consolidarAlmacenesRapido()
  .then(() => {
    console.log('\n🎉 Proceso completado en modo rápido!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n💥 Error fatal:', error)
    process.exit(1)
  })
