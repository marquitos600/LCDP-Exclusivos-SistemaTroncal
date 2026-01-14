/**
 * Analizar posición exacta del campo PIEZA
 */

const fs = require('fs')
const path = require('path')

const dosFilePath = path.join(__dirname, '..', 'MARCOS (2).txt')
const content = fs.readFileSync(dosFilePath, 'latin1')
const lines = content.split('\n').filter(l => l.trim().length > 0).slice(0, 10)

console.log('Analizando posición del campo PIEZA\n')

for (let i = 0; i < lines.length; i++) {
  const line = lines[i]

  // Buscar el precio (patrón: números+coma+2dígitos)
  const precioMatch = line.match(/(\d{8},\d{2})/)
  if (!precioMatch) continue

  const precioPos = line.indexOf(precioMatch[0])

  console.log(`Línea ${i + 1}:`)
  console.log(`Código: "${line.substring(0, 8)}"`)
  console.log(`Vehículo (9-45): "${line.substring(9, 45)}"`)
  console.log(`TP (45-48): "${line.substring(45, 48)}"`)

  // Extraer todo desde posición 48 hasta el precio
  const desdeTP = line.substring(48, precioPos)
  console.log(`Desde TP hasta precio (48-${precioPos}): "${desdeTP}"`)

  // Dividir por espacios múltiples
  const partes = desdeTP.split(/\s{2,}/)
  console.log(`Partes separadas por espacios dobles:`, partes.map(p => `"${p}"`))

  console.log()
}
