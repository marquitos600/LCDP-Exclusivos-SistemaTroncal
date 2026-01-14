/**
 * Script de migración de datos del sistema DOS a Supabase
 * Lee el archivo MARCOS (2).txt y migra los datos a la base de datos
 */

const { Pool } = require('pg')
const fs = require('fs')
const path = require('path')

/**
 * Parsea una línea del archivo TXT del sistema DOS
 * Basado en especificaciones del documento Especificacion_Columnas_Sistema_DOS_Actualizado.md
 *
 * Estructura del archivo (según análisis de posiciones fijas + separadores):
 * - Posición 0-8:   CÓDIGO (8 dígitos: 5 pieza + 2 fábrica + 1 calidad)
 * - Posición 9-45:  VEHÍCULO (descripción del modelo)
 * - Posición 45-48: TP (tipo de pieza - 2 dígitos)
 * - Posición 48-92: PIEZA + Campo5 + IDEM1 + IDEM2 (separados por 2+ espacios)
 * - Posición 92-104: VALOR (precio con formato 00000000,00)
 * - Posición 104-108: CANT (cantidad - 3 dígitos)
 * - Posición 108+: Ubicación física (opcional)
 */
function parseDosLine(line) {
  // Limpiar caracteres de control al final de la línea
  const cleanLine = line.replace(/[\r\n\u0000]+$/, '')

  // Asegurar que la línea tenga al menos la longitud mínima
  const paddedLine = cleanLine.padEnd(114, ' ')

  // Extraer campos según posiciones fijas (basado en análisis real del archivo)
  const codigo = paddedLine.substring(0, 8).trim()

  // Vehículo: desde posición 9 hasta antes del tipo de pieza (posición 45)
  const vehiculoRaw = paddedLine.substring(9, 45).trim()

  // Tipo de pieza: 2 dígitos en posición 45-48
  const tipoPieza = paddedLine.substring(45, 48).trim()

  // Zona entre TP y VALOR: contiene PIEZA, Campo5, IDEM1, IDEM2 separados por múltiples espacios
  const zonaDescripcion = paddedLine.substring(48, 92)

  // Separar por 2 o más espacios consecutivos
  const partes = zonaDescripcion.split(/\s{2,}/).filter(p => p.trim().length > 0)

  // Primera parte es siempre la PIEZA
  const pieza = partes[0] ? partes[0].trim() : ''

  // Segunda parte contiene Campo5 + IDEM1 + IDEM2 (separados por espacios simples)
  const codigosStr = partes[1] || ''
  const codigos = codigosStr.split(/\s+/).filter(c => c.length > 0)

  // Campo5 es el primero (usualmente "00000" o un número de 5 dígitos)
  const campo5 = codigos[0] || null

  // IDEM1 e IDEM2 son los siguientes códigos (si existen)
  const idem1 = codigos[1] || null
  const idem2 = codigos[2] || null

  // Valor: siempre está en posición 92-104 (formato: 00000000,00)
  const valorStr = paddedLine.substring(92, 104).trim()

  // Cantidad: 3 dígitos después del valor (posición 104-108)
  const cantidadStr = paddedLine.substring(104, 108).trim()

  // Ubicación: resto de la línea (posición 108+)
  const ubicacion = paddedLine.substring(108).trim()

  // Descomponer código en sus partes (5 dígitos pieza + 2 fábrica + 1 calidad)
  const codigoPieza = codigo.substring(0, 5)
  const codigoFabrica = codigo.substring(5, 7)
  const codigoCalidad = codigo.substring(7, 8)

  // Parsear valor: convertir coma a punto y parsear
  // IMPORTANTE: No alterar la magnitud del número
  // Ej: "00033511,80" → 33511.80 (NO 3511.80)
  // parseFloat automáticamente elimina los ceros a la izquierda sin afectar la magnitud
  const valor = parseFloat(valorStr.replace(',', '.')) || 0

  // Parsear cantidad
  const cantidad = parseInt(cantidadStr, 10) || 0

  // Parsear calidad (último dígito del código)
  const calidad = parseInt(codigoCalidad, 10) || null

  return {
    codigo,
    codigoPieza,
    codigoFabrica,
    codigoCalidad,
    vehiculo: vehiculoRaw,
    tipoPieza,
    pieza,
    idem1: idem1 && idem1 !== '00000' ? idem1 : null,
    idem2: idem2 && idem2 !== '00000' ? idem2 : null,
    valor,
    cantidad,
    ubicacion: ubicacion || null,
    calidad,
  }
}

/**
 * Migra los datos del sistema DOS a Supabase
 */
async function migrateDosData() {
  console.log('🚀 Iniciando migración de datos del sistema DOS...\n')

  // Configurar conexión
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres.nbxkjhxuwkprymbtdtae:vtOAR4Y7UlSA0xvw@aws-1-sa-east-1.pooler.supabase.com:6543/postgres',
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  })

  try {
    // Leer archivo MARCOS (2).txt
    const dosFilePath = path.join(__dirname, '..', 'MARCOS (2).txt')
    console.log(`📖 Leyendo archivo: ${dosFilePath}`)

    if (!fs.existsSync(dosFilePath)) {
      throw new Error(`Archivo no encontrado: ${dosFilePath}`)
    }

    const content = fs.readFileSync(dosFilePath, 'latin1') // DOS usa codificación Latin1
    const lines = content.split('\n')

    console.log(`📊 Total de líneas en el archivo: ${lines.length}`)

    // Obtener o crear almacén "Sistema DOS"
    console.log('\n🏢 Configurando almacén...')
    const almacenResult = await pool.query(`
      INSERT INTO almacenes (nombre, tipo, direccion, descripcion)
      VALUES ('Sistema DOS', 'deposito', 'Migrado desde sistema legacy', 'Almacén principal del sistema DOS migrado')
      ON CONFLICT DO NOTHING
      RETURNING id
    `)

    let almacenId
    if (almacenResult.rows.length > 0) {
      almacenId = almacenResult.rows[0].id
      console.log(`✅ Almacén creado con ID: ${almacenId}`)
    } else {
      const existingAlmacen = await pool.query(`
        SELECT id FROM almacenes WHERE nombre = 'Sistema DOS' LIMIT 1
      `)
      almacenId = existingAlmacen.rows[0].id
      console.log(`✅ Usando almacén existente con ID: ${almacenId}`)
    }

    // Contadores
    let totalProcessed = 0
    let totalInserted = 0
    let totalUpdated = 0
    let totalErrors = 0

    console.log('\n📦 Procesando productos...')
    console.log('─'.repeat(60))

    // Procesar cada línea
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim()

      // Ignorar líneas vacías
      if (line.length === 0) continue

      try {
        const record = parseDosLine(line)
        totalProcessed++

        // Mostrar progreso cada 1000 registros
        if (totalProcessed % 1000 === 0) {
          console.log(`⏳ Procesados: ${totalProcessed}/${lines.length} (${Math.round(totalProcessed/lines.length*100)}%)`)
        }

        // Insertar o actualizar producto
        const productResult = await pool.query(`
          INSERT INTO productos (
            codigo,
            codigo_pieza,
            codigo_fabrica,
            codigo_color,
            vehiculo_descripcion,
            tipo_pieza,
            pieza_descripcion,
            codigo_equivalente,
            codigo_proveedor,
            precio_costo,
            ubicacion_fisica,
            calidad,
            activo
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, true)
          ON CONFLICT (codigo)
          DO UPDATE SET
            codigo_pieza = EXCLUDED.codigo_pieza,
            codigo_fabrica = EXCLUDED.codigo_fabrica,
            codigo_color = EXCLUDED.codigo_color,
            vehiculo_descripcion = EXCLUDED.vehiculo_descripcion,
            tipo_pieza = EXCLUDED.tipo_pieza,
            pieza_descripcion = EXCLUDED.pieza_descripcion,
            codigo_equivalente = EXCLUDED.codigo_equivalente,
            codigo_proveedor = EXCLUDED.codigo_proveedor,
            precio_costo = EXCLUDED.precio_costo,
            ubicacion_fisica = EXCLUDED.ubicacion_fisica,
            calidad = EXCLUDED.calidad,
            updated_at = CURRENT_TIMESTAMP
          RETURNING id, (xmax = 0) AS inserted
        `, [
          record.codigo,
          record.codigoPieza,
          record.codigoFabrica,
          record.codigoCalidad,
          record.vehiculo,
          record.tipoPieza,
          record.pieza,
          record.idem1 !== '00000' ? record.idem1 : null,
          record.idem2 || null,
          record.valor,
          record.ubicacion || null,
          record.calidad
        ])

        const productoId = productResult.rows[0].id
        const wasInserted = productResult.rows[0].inserted

        if (wasInserted) {
          totalInserted++
        } else {
          totalUpdated++
        }

        // Insertar o actualizar stock
        await pool.query(`
          INSERT INTO stock (producto_id, almacen_id, cantidad, stock_minimo)
          VALUES ($1, $2, $3, 0)
          ON CONFLICT (producto_id, almacen_id)
          DO UPDATE SET
            cantidad = EXCLUDED.cantidad,
            updated_at = CURRENT_TIMESTAMP
        `, [productoId, almacenId, record.cantidad])

      } catch (error) {
        totalErrors++
        if (totalErrors <= 10) {
          console.error(`❌ Error en línea ${i + 1}: ${line}`)
          console.error(`   ${error.message}`)
        }
      }
    }

    console.log('\n' + '─'.repeat(60))
    console.log('✅ Migración completada!\n')
    console.log('📊 Resumen:')
    console.log(`   • Total procesado: ${totalProcessed}`)
    console.log(`   • Productos insertados: ${totalInserted}`)
    console.log(`   • Productos actualizados: ${totalUpdated}`)
    console.log(`   • Errores: ${totalErrors}`)

    // Mostrar estadísticas
    const stats = await pool.query(`
      SELECT
        COUNT(*) as total_productos,
        SUM(s.cantidad) as total_stock,
        COUNT(DISTINCT tipo_pieza) as tipos_pieza
      FROM productos p
      LEFT JOIN stock s ON p.id = s.producto_id
    `)

    console.log('\n📈 Estadísticas de la base de datos:')
    console.log(`   • Total de productos: ${stats.rows[0].total_productos}`)
    console.log(`   • Stock total: ${stats.rows[0].total_stock}`)
    console.log(`   • Tipos de pieza diferentes: ${stats.rows[0].tipos_pieza}`)

  } catch (error) {
    console.error('\n❌ Error durante la migración:', error)
    process.exit(1)
  } finally {
    await pool.end()
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  migrateDosData()
}

module.exports = { migrateDosData }
