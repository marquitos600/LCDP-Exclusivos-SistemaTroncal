# Migración del Sistema DOS a Supabase

Este documento explica cómo migrar los datos del sistema DOS legacy a la nueva base de datos de Supabase.

## Archivos Creados

### 1. Schema Actualizado
- **Archivo**: `lib/database/migrations.sql`
- **Cambios**: Se agregaron campos del sistema DOS a la tabla `productos`:
  - `codigo_pieza`: Primeros 5 dígitos del código
  - `codigo_fabrica`: Dígitos 6-7 del código
  - `codigo_color`: Dígito 8 del código
  - `vehiculo_descripcion`: Descripción completa del vehículo
  - `tipo_pieza`: Tipo de pieza (TP) del sistema DOS
  - `pieza_descripcion`: Descripción de la pieza
  - `codigo_equivalente`: IDEM1 - código de pieza equivalente
  - `codigo_proveedor`: IDEM2 - código de fábrica/proveedor
  - `precio_costo`: VALOR1 - precio de costo
  - `ubicacion_fisica`: ID_EXTRA1 - ubicación en depósito

### 2. Parser de Archivos TXT
- **Archivo**: `lib/utils/dos-parser.ts`
- **Función**: Parsea archivos de ancho fijo del sistema DOS
- **Características**:
  - Lee archivos con codificación Latin1 (estándar DOS)
  - Extrae campos según posiciones fijas
  - Maneja conversión de formatos (números con coma, etc.)

### 3. Script de Migración
- **Archivo**: `scripts/migrate-dos.js`
- **Función**: Migra datos desde `MARCOS (2).txt` a Supabase
- **Características**:
  - Crea almacén "Sistema DOS" si no existe
  - Inserta o actualiza productos
  - Actualiza stock correspondiente
  - Muestra progreso y estadísticas

## Estructura del Archivo TXT (Sistema DOS)

El archivo `MARCOS (2).txt` tiene un formato de ancho fijo con las siguientes posiciones:

| Columnas  | Campo           | Descripción                          |
|-----------|-----------------|--------------------------------------|
| 1-8       | CÓDIGO          | Código completo (pieza+fábrica+color)|
| 9-48      | VEHICULO        | Descripción del vehículo             |
| 49-50     | TP              | Tipo de pieza                        |
| 51-74     | PIEZA           | Descripción de la pieza              |
| 75-79     | IDEM1           | Código equivalente                   |
| 80-96     | IDEM2           | Código de proveedor                  |
| 97-108    | VALOR1          | Precio de costo (formato: 00063766,54)|
| 109-111   | CANT            | Cantidad en stock                    |
| 112-116   | ID_EXTRA1       | Ubicación física                     |

### Ejemplo de Registro
```
10001056 TOYOTA CARINA 77-83                 01 PARABRISAS           00000                  00064593,15 000
```

Desglose:
- `10001056` → Código completo
  - `10001` → Código pieza
  - `05` → Código fábrica
  - `6` → Código color
- `TOYOTA CARINA 77-83` → Vehículo
- `01` → Tipo de pieza (parabrisas)
- `PARABRISAS` → Descripción
- `00000` → Sin equivalente
- (vacío) → Sin código de proveedor
- `00064593,15` → Precio: $64,593.15
- `000` → Stock: 0 unidades
- (vacío) → Sin ubicación física

## Pasos para Migrar

### 1. Inicializar la Base de Datos

Primero, asegúrate de que el schema esté actualizado:

```bash
npm run db:init
```

Esto ejecutará el archivo `migrations.sql` con el nuevo schema actualizado.

### 2. Ejecutar la Migración

Migra los datos del sistema DOS:

```bash
npm run db:migrate-dos
```

Este comando:
1. Lee el archivo `MARCOS (2).txt`
2. Parsea cada línea según el formato de ancho fijo
3. Inserta/actualiza productos en la tabla `productos`
4. Actualiza el stock en la tabla `stock`
5. Muestra progreso cada 1000 registros
6. Al finalizar muestra estadísticas completas

### 3. Verificar la Migración

El script mostrará un resumen como:

```
✅ Migración completada!

📊 Resumen:
   • Total procesado: 18000
   • Productos insertados: 17500
   • Productos actualizados: 500
   • Errores: 0

📈 Estadísticas de la base de datos:
   • Total de productos: 17500
   • Stock total: 5420
   • Tipos de pieza diferentes: 15
```

## Notas Importantes

### Codificación
- El archivo DOS usa codificación **Latin1** (no UTF-8)
- El parser está configurado para leer correctamente esta codificación

### Manejo de Duplicados
- Si un código ya existe, se **actualiza** el registro
- Usa `ON CONFLICT` para evitar duplicados

### Stock
- Se crea un almacén llamado "Sistema DOS"
- Todo el stock se asigna a este almacén
- Cantidades negativas se convierten a 0

### Campos Opcionales
- `IDEM1 = 00000` → Se guarda como `NULL`
- Ubicaciones vacías → Se guardan como `NULL`
- IDEM2 puede contener múltiples códigos separados por espacios

## Compatibilidad

El nuevo schema mantiene compatibilidad con el sistema anterior:
- Los campos originales (`marca`, `modelo`, `año`, etc.) siguen existiendo
- Son opcionales para permitir migración gradual
- Los nuevos campos del DOS están separados claramente

## Próximos Pasos

Después de la migración:
1. Verificar que todos los productos se hayan importado correctamente
2. Revisar los tipos de pieza únicos (`tipo_pieza`)
3. Normalizar datos si es necesario (separar marca/modelo del campo `vehiculo_descripcion`)
4. Configurar relaciones de equivalencias usando `codigo_equivalente`
