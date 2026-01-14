/**
 * Parser para archivos TXT del sistema DOS
 * Lee archivos de ancho fijo según especificación
 */

export interface DosRecord {
  codigo: string;                    // Columnas 1-8
  codigoPieza: string;               // Primeros 5 dígitos
  codigoFabrica: string;             // Dígitos 6-7
  codigoColor: string;               // Dígito 8
  vehiculo: string;                  // Columnas 9-48
  tipoPieza: string;                 // Columnas 49-50
  pieza: string;                     // Columnas 51-74
  idem1: string;                     // Columnas 75-79
  idem2: string;                     // Columnas 80-96
  valor: number;                     // Columnas 97-108
  cantidad: number;                  // Columnas 109-111
  ubicacion: string;                 // Columnas 112-116
}

/**
 * Parsea una línea del archivo TXT del sistema DOS
 * @param line Línea completa del archivo
 * @returns Objeto DosRecord con los datos parseados
 */
export function parseDosLine(line: string): DosRecord {
  // Asegurar que la línea tenga al menos la longitud mínima
  const paddedLine = line.padEnd(116, ' ');

  // Extraer campos según posiciones fijas
  const codigo = paddedLine.substring(0, 8).trim();
  const vehiculo = paddedLine.substring(8, 48).trim();
  const tipoPieza = paddedLine.substring(48, 50).trim();
  const pieza = paddedLine.substring(50, 74).trim();
  const idem1 = paddedLine.substring(74, 79).trim();
  const idem2 = paddedLine.substring(79, 96).trim();
  const valorStr = paddedLine.substring(96, 108).trim();
  const cantidadStr = paddedLine.substring(108, 111).trim();
  const ubicacion = paddedLine.substring(111, 116).trim();

  // Descomponer código en sus partes
  const codigoPieza = codigo.substring(0, 5);
  const codigoFabrica = codigo.substring(5, 7);
  const codigoColor = codigo.substring(7, 8);

  // Parsear valor (formato: 00063766,54)
  const valor = parseFloat(valorStr.replace(',', '.')) || 0;

  // Parsear cantidad
  const cantidad = parseInt(cantidadStr, 10) || 0;

  return {
    codigo,
    codigoPieza,
    codigoFabrica,
    codigoColor,
    vehiculo,
    tipoPieza,
    pieza,
    idem1,
    idem2,
    valor,
    cantidad,
    ubicacion,
  };
}

/**
 * Parsea un archivo TXT completo del sistema DOS
 * @param content Contenido completo del archivo
 * @returns Array de registros parseados
 */
export function parseDosFile(content: string): DosRecord[] {
  const lines = content.split('\n');
  const records: DosRecord[] = [];

  for (const line of lines) {
    // Ignorar líneas vacías
    if (line.trim().length === 0) {
      continue;
    }

    try {
      const record = parseDosLine(line);
      records.push(record);
    } catch (error) {
      console.error(`Error parseando línea: ${line}`, error);
    }
  }

  return records;
}

/**
 * Lee y parsea un archivo TXT del sistema DOS desde el sistema de archivos
 * @param filePath Ruta al archivo TXT
 * @returns Array de registros parseados
 */
export async function readDosFile(filePath: string): Promise<DosRecord[]> {
  const fs = await import('fs/promises');
  const content = await fs.readFile(filePath, 'latin1'); // DOS usa codificación Latin1
  return parseDosFile(content);
}
