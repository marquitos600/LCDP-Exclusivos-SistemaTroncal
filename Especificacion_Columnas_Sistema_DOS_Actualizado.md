# **Especificación de Columnas – Sistema DOS / TXT de Piezas (Actualizado)**

El siguiente documento detalla la estructura y significado de cada columna utilizada en los archivos TXT del sistema DOS, según las aclaraciones brindadas por el responsable del aplicativo. Se incluyen observaciones relevantes para interpretación, mantenimiento e integración con otros sistemas.

| Nº | Campo | Significado confirmado | Ejemplo | Observación |
| :---- | :---- | :---- | :---- | :---- |
| 1 | **CÓDIGO** | 5 dígitos pieza + 2 fábrica + 1 calidad | 71641052 | Clave principal (últimos 3 dígitos: 05=fábrica, 2=calidad) |
| 2 | **VEHÍCULO** | Descripción del modelo | AUDI A4 1 94/00 B5 | Texto descriptivo del vehículo |
| 3 | **TP** | Tipo de pieza (clasificación de precios) | 21 | Ej. 21 = puertas, 01 = parabrisas, etc. |
| 4 | **PIEZA** | Descripción textual | PTA TRA IZQ | Parte o ubicación de la pieza |
| 5 | **(sin uso definido)** | Campo reservado o en desuso | — | A veces contiene valores residuales o internos |
| 6 | **IDEM1** | Código equivalente de otra pieza | 00000 | Vincula piezas similares o equivalentes |
| 7 | **IDEM2** | Código de fábrica o proveedor | 059615 | Usado en pedidos a fábrica |
| 8 | **VALOR1** | Precio de costo o venta | 00033511,80 | Valor numérico; **$33.511,80** luego de conversión |
| 9 | **CANT** | Cantidad disponible (3 dígitos) | 002 | Stock actual (no negativo) |
| 10 | **ID_EXTRA1** | Ubicación física (4 alfanuméricos) | A123 | Depósito o estantería |
| 11 | **ID_EXTRA2** | No definido / reservado | — | Sin uso actual |

Documento actualizado con base en la información validada el **15 de octubre de 2025**.

---

## 🧩 Ejemplo de cómo luce el stock en el Sistema DOS

### Estructura con separadores visibles

```
1          2                      3   4               5        6        7             8           9     10
32944052 | RENAULT SANDERO 2 14 | 21 | PTA DEL DER | 31944 | 331310 | 00033511,80 | 001 | 9719
```

### Texto crudo real:

```
32944052 RENAULT SANDERO 2 14                21 PTA DEL DER          31944 331310           00033511,80 001 9719
```

---

## ✅ Interpretación esperada

| Campo | Valor | Descripción |
|--------|--------|-------------|
| **Código** | 32944052 | Identificador único de la pieza (329440=pieza, 05=fábrica, 2=calidad) |
| **Vehículo** | RENAULT SANDERO 2 14 | Modelo y versión |
| **Tipo (TP)** | 21 | Clasificación de pieza |
| **Pieza** | PTA DEL DER | Descripción principal |
| **(sin uso definido)** | 31944 | Valor auxiliar sin relevancia funcional |
| **IDEM1** | 331310 | Código equivalente |
| **VALOR1** | 00033511,80 → **$33.511,80** | Precio numérico (coma → punto) |
| **CANT** | 001 | Stock disponible |
| **Ubicación física (ID_EXTRA1)** | 9719 | Identificación del depósito o estantería |

---

## ⚠️ Errores comunes en migraciones

1. ❌ **Campo 5 (“sin uso definido”) concatenado a la descripción.**  
   → Provoca textos erróneos como “PTA DEL DER 31944”.

2. ❌ **Precios interpretados incorrectamente.**  
   → “00033511,80” leído como “$3.511,80” en lugar de **$33.511,80**.  
   → Es necesario eliminar sólo los ceros iniciales sin afectar la magnitud.

3. ❌ **Coma decimal no convertida.**  
   → Convertir `,` → `.` antes de parsear a número.

---

## 💡 Recomendaciones técnicas de migración

Para procesar correctamente los TXT del Sistema DOS:

- **Usar separaciones fijas o expresiones regulares robustas.**
- No unir campos contiguos por espacios sin definir límites.
- **Conversión de precios:**  
  ```js
  const valor = "00033511,80";
  const precio = parseFloat(valor.replace(",", "."));
  // → 33511.80
  ```
- **Ejemplo de regex sugerido:**
  ```regex
  ^(\d{8})\s+(.+?)\s{2,}(\d{2})\s+([A-Z0-9\s/]+?)\s+(\d*)\s+(\d*)\s+(\d+,\d{2})\s+(\d{3})\s*(\w*)$
  ```

---

## 📚 Ejemplos adicionales

```
10349016 AUDI A4 4 2016-> B9                 01 PARABRISAS C/SEN     00000 10349            00250425,00 001 EE11 
10349066 AUDI A4 4 2016-> B9                 01 PARABRISAS C/SEN     00000 0051630          00265586,74 000      
10349076 AUDI A4 4 2016-> B9                 01 PARABRISAS C/SEN     00000                  00255348,70 000      
10350016 AUDI A3 3 13/20                     01 PSAS C/SENSOR        00000 10350            00212940,00 001 AL13 
10350027 AUDI A3 3 13/20                     01 PSAS C/SENSOR        00000 1378635 1409984  00257590,56 000      
10350057 AUDI A3 3 13/20                     01 PSAS C/SENSOR        00000 051530  051730   00221799,90 002 EB13 
10350067 AUDI A3 3 13/20                     01 PSAS C/SENSOR        00000 0051332 0051333  00195866,91 000      
```
