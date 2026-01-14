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

async function consolidarAlmacenes() {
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

    console.log('\n=== PASO 3: Consolidando stock en Glass Depot ===\n')

    // Obtener todos los almacenes excepto Glass Depot
    const otrosAlmacenes = almacenesResult.rows.filter(a => a.id !== glassDepotId)

    if (otrosAlmacenes.length === 0) {
      console.log('✓ No hay otros almacenes para consolidar')
    } else {
      await client.query('BEGIN')

      for (const almacen of otrosAlmacenes) {
        if (almacen.stock_total > 0) {
          console.log(`\nTransfiriendo stock de "${almacen.nombre}" (${almacen.stock_total} unidades)...`)

          // Para cada producto en este almacén
          const stockResult = await client.query(`
            SELECT producto_id, cantidad
            FROM stock
            WHERE almacen_id = $1 AND cantidad > 0
          `, [almacen.id])

          for (const stock of stockResult.rows) {
            // Verificar si ya existe stock en Glass Depot para este producto
            const existeEnDepot = await client.query(`
              SELECT id, cantidad
              FROM stock
              WHERE almacen_id = $1 AND producto_id = $2
            `, [glassDepotId, stock.producto_id])

            if (existeEnDepot.rows.length > 0) {
              // Sumar al stock existente
              await client.query(`
                UPDATE stock
                SET cantidad = cantidad + $1,
                    updated_at = NOW()
                WHERE almacen_id = $2 AND producto_id = $3
              `, [stock.cantidad, glassDepotId, stock.producto_id])
            } else {
              // Crear nuevo registro de stock
              await client.query(`
                INSERT INTO stock (producto_id, almacen_id, cantidad, stock_minimo)
                VALUES ($1, $2, $3, 1)
              `, [stock.producto_id, glassDepotId, stock.cantidad])
            }
          }

          console.log(`  ✓ ${stockResult.rows.length} productos transferidos`)
        }
      }

      await client.query('COMMIT')
      console.log('\n✓ Stock consolidado exitosamente en Glass Depot')
    }

    console.log('\n=== PASO 4: Eliminando almacenes vacíos y otros almacenes ===\n')

    await client.query('BEGIN')

    // Primero, eliminar registros de stock con cantidad = 0 o de otros almacenes
    const deleteStockResult = await client.query(`
      DELETE FROM stock
      WHERE cantidad = 0 OR almacen_id != $1
      RETURNING almacen_id
    `, [glassDepotId])

    console.log(`✓ ${deleteStockResult.rowCount} registros de stock eliminados`)

    // Ahora eliminar almacenes que no sean Glass Depot
    const deleteAlmacenesResult = await client.query(`
      DELETE FROM almacenes
      WHERE id != $1
      RETURNING nombre
    `, [glassDepotId])

    console.log(`✓ ${deleteAlmacenesResult.rowCount} almacenes eliminados:`)
    deleteAlmacenesResult.rows.forEach(a => console.log(`  - ${a.nombre}`))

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

consolidarAlmacenes()
  .then(() => {
    console.log('\n🎉 Proceso completado')
    process.exit(0)
  })
  .catch((error) => {
    console.error('\n💥 Error fatal:', error)
    process.exit(1)
  })
