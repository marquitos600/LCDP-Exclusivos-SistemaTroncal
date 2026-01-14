/**
 * Script para analizar la estructura exacta de las líneas del archivo DOS
 */

const fs = require('fs')
const path = require('path')

function analyzeStructure() {
  const dosFilePath = path.join(__dirname, '..', 'MARCOS (2).txt')
  const content = fs.readFileSync(dosFilePath, 'latin1')
  const lines = content.split('\n').filter(l => l.trim().length > 0).slice(0, 5)

  console.log('Analizando estructura de líneas del Sistema DOS\n')
  console.log('═'.repeat(120))

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    console.log(`\nLínea ${i + 1}:`)
    console.log('─'.repeat(120))
    console.log('Raw:', JSON.stringify(line))
    console.log('Longitud:', line.length)
    console.log('\nCaracteres con posiciones:')

    // Mostrar cada 10 caracteres con su posición
    for (let pos = 0; pos < line.length; pos += 10) {
      const chunk = line.substring(pos, pos + 10)
      const visual = chunk.replace(/ /g, '·')
      console.log(`[${pos.toString().padStart(3, '0')}-${(pos + 9).toString().padStart(3, '0')}]: "${visual}" -> "${chunk}"`)
    }

    // Intentar identificar campos manualmente
    console.log('\nIdentificación de campos:')
    console.log('CÓDIGO (0-8):', `"${line.substring(0, 8)}"`)
    console.log('Después de código (8-50):', `"${line.substring(8, 50)}"`)
    console.log('Resto (50+):', `"${line.substring(50)}"`)

    // Buscar el precio (patrón: números+coma+2dígitos)
    const precioMatch = line.match(/(\d{8},\d{2})/)
    if (precioMatch) {
      const precioPos = line.indexOf(precioMatch[0])
      console.log(`\nPRECIO encontrado en posición ${precioPos}: "${precioMatch[0]}"`)
      console.log('Antes del precio:', `"${line.substring(0, precioPos)}"`)
      console.log('Después del precio:', `"${line.substring(precioPos + precioMatch[0].length)}"`)
    }

    // Buscar cantidad (últimos 3 dígitos antes de espacios opcionales)
    const cantMatch = line.match(/(\d{3})\s*(\w*)$/)
    if (cantMatch) {
      console.log(`\nCANTIDAD: "${cantMatch[1]}", UBICACIÓN: "${cantMatch[2] || '(vacío)'}"`)
    }
  }
}

analyzeStructure()
