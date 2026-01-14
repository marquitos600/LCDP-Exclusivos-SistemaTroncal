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

async function diagnosticar() {
  const client = await pool.connect()

  try {
    const busqueda = 'renault sandero 1 08'

    console.log(`\n=== Buscando: "${busqueda}" ===\n`)

    // Query similar a la que usa la API
    const result = await client.query(`
      SELECT
        p.id,
        p.codigo,
        p.vehiculo_descripcion,
        p.tipo_pieza,
        p.pieza_descripcion,
        p.codigo_pieza,
        p.codigo_fabrica,
        p.calidad,
        COUNT(*) OVER() as total_count
      FROM productos p
      WHERE p.activo = true
        AND (
          LOWER(p.vehiculo_descripcion) LIKE LOWER($1) OR
          LOWER(p.pieza_descripcion) LIKE LOWER($1) OR
          LOWER(p.codigo) LIKE LOWER($1)
        )
      ORDER BY p.vehiculo_descripcion, p.tipo_pieza
      LIMIT 100
    `, [`%${busqueda}%`])

    console.log(`Total de registros encontrados: ${result.rows.length}\n`)

    // Agrupar por vehiculo_descripcion
    const grupos = new Map()

    result.rows.forEach(row => {
      const key = row.vehiculo_descripcion
      if (!grupos.has(key)) {
        grupos.set(key, [])
      }
      grupos.get(key).push(row)
    })

    console.log(`Total de vehiculo_descripcion únicos: ${grupos.size}\n`)

    console.log('=== Detalles por grupo ===\n')

    for (const [vehiculo, productos] of grupos) {
      console.log(`\n📦 ${vehiculo || '(sin vehículo)'}`)
      console.log(`   Total productos: ${productos.length}`)

      // Mostrar algunos ejemplos
      console.log('   Ejemplos:')
      productos.slice(0, 5).forEach(p => {
        console.log(`      - Código: ${p.codigo} | Pieza: ${p.tipo_pieza || 'N/A'} | ID: ${p.id}`)
      })

      if (productos.length > 5) {
        console.log(`      ... y ${productos.length - 5} más`)
      }
    }

    console.log('\n=== Verificando unicidad de códigos ===\n')

    const codigosUnicos = new Set()
    const codigosDuplicados = []

    result.rows.forEach(row => {
      if (codigosUnicos.has(row.codigo)) {
        codigosDuplicados.push(row.codigo)
      }
      codigosUnicos.add(row.codigo)
    })

    console.log(`Códigos únicos: ${codigosUnicos.size}`)
    console.log(`Total registros: ${result.rows.length}`)

    if (codigosDuplicados.length > 0) {
      console.log(`\n⚠️  ADVERTENCIA: Hay ${codigosDuplicados.length} códigos duplicados:`)
      codigosDuplicados.slice(0, 10).forEach(codigo => {
        const registros = result.rows.filter(r => r.codigo === codigo)
        console.log(`\n   Código: ${codigo}`)
        registros.forEach(r => {
          console.log(`      - ID: ${r.id} | Vehículo: ${r.vehiculo_descripcion}`)
        })
      })
    } else {
      console.log('✓ No hay códigos duplicados en los resultados')
    }

  } catch (error) {
    console.error('Error:', error)
  } finally {
    client.release()
    await pool.end()
  }
}

diagnosticar()