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

async function crearAlmacenSol() {
  const client = await pool.connect()

  try {
    console.log('=== Creando almacén "Sol" ===\n')

    // Verificar si ya existe
    const checkExiste = await client.query(
      `SELECT id, nombre FROM almacenes WHERE nombre = 'Sol'`
    )

    if (checkExiste.rows.length > 0) {
      console.log('⚠️  El almacén "Sol" ya existe')
      console.log(`   ID: ${checkExiste.rows[0].id}`)
      console.log(`   Nombre: ${checkExiste.rows[0].nombre}`)
      return
    }

    // Crear el almacén
    const result = await client.query(
      `INSERT INTO almacenes (nombre, tipo, activo, descripcion)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      ['Sol', 'local', true, 'Almacén Sol']
    )

    const almacen = result.rows[0]

    console.log('✅ Almacén "Sol" creado exitosamente\n')
    console.log('📋 Detalles del almacén:')
    console.log('─'.repeat(50))
    console.log(`ID:          ${almacen.id}`)
    console.log(`Nombre:      ${almacen.nombre}`)
    console.log(`Tipo:        ${almacen.tipo}`)
    console.log(`Activo:      ${almacen.activo ? 'Sí' : 'No'}`)
    console.log(`Descripción: ${almacen.descripcion || 'N/A'}`)
    console.log('─'.repeat(50))

    // Mostrar todos los almacenes
    const todosAlmacenes = await client.query(
      `SELECT nombre, tipo, activo FROM almacenes ORDER BY nombre`
    )

    console.log('\n📦 Almacenes actuales:')
    todosAlmacenes.rows.forEach((a, idx) => {
      console.log(`${idx + 1}. ${a.nombre} (${a.tipo}) - ${a.activo ? 'Activo' : 'Inactivo'}`)
    })

  } catch (error) {
    console.error('\n❌ Error al crear almacén:', error.message)
    throw error
  } finally {
    client.release()
    await pool.end()
  }
}

crearAlmacenSol()
