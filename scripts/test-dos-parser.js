/**
 * Script de prueba para validar el parseo de líneas del sistema DOS
 * Verifica que los errores comunes mencionados en la especificación se corrijan correctamente
 */

const fs = require('fs')
const path = require('path')

/**
 * Parsea una línea del archivo TXT del sistema DOS
 * Basado en especificaciones del documento Especificacion_Columnas_Sistema_DOS_Actualizado.md
 *
 * Estructura del archivo (según análisis de posiciones fijas + separadores):
 * - Posición 0-8:   CÓDIGO (8 dígitos: 5 pieza + 2 fábrica + 1 color)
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

  // Descomponer código en sus partes (5 dígitos pieza + 2 fábrica + 1 color)
  const codigoPieza = codigo.substring(0, 5)
  const codigoFabrica = codigo.substring(5, 7)
  const codigoColor = codigo.substring(7, 8)

  // Parsear valor: convertir coma a punto y parsear
  // IMPORTANTE: No alterar la magnitud del número
  // Ej: "00033511,80" → 33511.80 (NO 3511.80)
  // parseFloat automáticamente elimina los ceros a la izquierda sin afectar la magnitud
  const valor = parseFloat(valorStr.replace(',', '.')) || 0

  // Parsear cantidad
  const cantidad = parseInt(cantidadStr, 10) || 0

  return {
    codigo,
    codigoPieza,
    codigoFabrica,
    codigoColor,
    vehiculo: vehiculoRaw,
    tipoPieza,
    pieza,
    campo5,
    idem1: idem1 && idem1 !== '00000' ? idem1 : null,
    idem2: idem2 && idem2 !== '00000' ? idem2 : null,
    valor,
    cantidad,
    ubicacion: ubicacion || null,
  }
}

/**
 * Función de prueba
 */
function testParser() {
  console.log('🧪 Probando parser del Sistema DOS\n')
  console.log('═'.repeat(80))

  // Ejemplo del documento de especificación
  const testCases = [
    {
      name: 'Ejemplo de la especificación',
      line: '32944052 RENAULT SANDERO 2 14                21 PTA DEL DER          31944 331310           00033511,80 001 9719',
      expected: {
        codigo: '32944052',
        vehiculo: 'RENAULT SANDERO 2 14',
        tipoPieza: '21',
        pieza: 'PTA DEL DER',
        valor: 33511.80,
        cantidad: 1,
        ubicacion: '9719'
      }
    },
    {
      name: 'Ejemplo del archivo real (línea 1)',
      line: '10001056 TOYOTA CARINA 77-83                 01 PARABRISAS           00000                  00064593,15 000      ',
      expected: {
        codigo: '10001056',
        vehiculo: 'TOYOTA CARINA 77-83',
        tipoPieza: '01',
        pieza: 'PARABRISAS',
        valor: 64593.15,
        cantidad: 0
      }
    },
    {
      name: 'Ejemplo con IDEM y ubicación',
      line: '10010095 FIAT 600                            01 PARABRISAS           00000 0                00025000,00 002 IJ09 ',
      expected: {
        codigo: '10010095',
        vehiculo: 'FIAT 600',
        tipoPieza: '01',
        pieza: 'PARABRISAS',
        valor: 25000.00,
        cantidad: 2,
        ubicacion: 'IJ09'
      }
    }
  ]

  let passed = 0
  let failed = 0

  for (const testCase of testCases) {
    console.log(`\n📋 Prueba: ${testCase.name}`)
    console.log('─'.repeat(80))
    console.log(`Línea: ${testCase.line}`)
    console.log()

    try {
      const result = parseDosLine(testCase.line)

      console.log('✅ Parseado exitoso:')
      console.log(`   Código: ${result.codigo} (pieza: ${result.codigoPieza}, fábrica: ${result.codigoFabrica}, color: ${result.codigoColor})`)
      console.log(`   Vehículo: ${result.vehiculo}`)
      console.log(`   Tipo pieza: ${result.tipoPieza}`)
      console.log(`   Pieza: ${result.pieza}`)
      console.log(`   Campo5 (sin uso): ${result.campo5 || '(vacío)'}`)
      console.log(`   IDEM1: ${result.idem1 || '(vacío)'}`)
      console.log(`   IDEM2: ${result.idem2 || '(vacío)'}`)
      console.log(`   Valor: $${result.valor.toFixed(2)}`)
      console.log(`   Cantidad: ${result.cantidad}`)
      console.log(`   Ubicación: ${result.ubicacion || '(vacío)'}`)

      // Validar expectativas
      let allCorrect = true
      if (testCase.expected.codigo && result.codigo !== testCase.expected.codigo) {
        console.log(`   ❌ Código incorrecto: esperado ${testCase.expected.codigo}, obtenido ${result.codigo}`)
        allCorrect = false
      }
      if (testCase.expected.vehiculo && result.vehiculo !== testCase.expected.vehiculo) {
        console.log(`   ❌ Vehículo incorrecto: esperado "${testCase.expected.vehiculo}", obtenido "${result.vehiculo}"`)
        allCorrect = false
      }
      if (testCase.expected.tipoPieza && result.tipoPieza !== testCase.expected.tipoPieza) {
        console.log(`   ❌ Tipo pieza incorrecto: esperado ${testCase.expected.tipoPieza}, obtenido ${result.tipoPieza}`)
        allCorrect = false
      }
      if (testCase.expected.pieza && result.pieza !== testCase.expected.pieza) {
        console.log(`   ❌ Pieza incorrecta: esperado "${testCase.expected.pieza}", obtenido "${result.pieza}"`)
        allCorrect = false
      }
      if (testCase.expected.valor && Math.abs(result.valor - testCase.expected.valor) > 0.01) {
        console.log(`   ❌ Valor incorrecto: esperado $${testCase.expected.valor}, obtenido $${result.valor}`)
        allCorrect = false
      }
      if (testCase.expected.cantidad !== undefined && result.cantidad !== testCase.expected.cantidad) {
        console.log(`   ❌ Cantidad incorrecta: esperado ${testCase.expected.cantidad}, obtenido ${result.cantidad}`)
        allCorrect = false
      }
      if (testCase.expected.ubicacion && result.ubicacion !== testCase.expected.ubicacion) {
        console.log(`   ❌ Ubicación incorrecta: esperado "${testCase.expected.ubicacion}", obtenido "${result.ubicacion}"`)
        allCorrect = false
      }

      if (allCorrect) {
        console.log('   ✅ Todas las validaciones pasaron')
        passed++
      } else {
        failed++
      }

    } catch (error) {
      console.log(`❌ Error al parsear: ${error.message}`)
      failed++
    }
  }

  console.log('\n' + '═'.repeat(80))
  console.log(`\n📊 Resultados: ${passed} pasaron, ${failed} fallaron\n`)

  // Probar con el archivo real
  console.log('═'.repeat(80))
  console.log('\n📂 Probando con archivo real (primeras 10 líneas)...\n')

  try {
    const dosFilePath = path.join(__dirname, '..', 'MARCOS (2).txt')
    const content = fs.readFileSync(dosFilePath, 'latin1')
    const lines = content.split('\n').filter(l => l.trim().length > 0).slice(0, 10)

    console.log(`Total de líneas a probar: ${lines.length}\n`)

    let successCount = 0
    for (let i = 0; i < lines.length; i++) {
      try {
        const result = parseDosLine(lines[i])
        console.log(`✅ Línea ${i + 1}: ${result.codigo} - ${result.vehiculo} - ${result.pieza} - $${result.valor.toFixed(2)}`)
        successCount++
      } catch (error) {
        console.log(`❌ Línea ${i + 1}: Error - ${error.message}`)
      }
    }

    console.log(`\n✅ ${successCount}/${lines.length} líneas parseadas exitosamente`)

  } catch (error) {
    console.log(`❌ Error al leer archivo: ${error.message}`)
  }
}

// Ejecutar pruebas
if (require.main === module) {
  testParser()
}

module.exports = { parseDosLine }
