# **Especificación de Columnas \- Sistema DOS / TXT de Piezas**

El siguiente documento detalla la estructura y significado de cada columna utilizada en los archivos TXT del sistema DOS, según las aclaraciones brindadas por el responsable del aplicativo. Se incluyen observaciones relevantes para interpretación, mantenimiento e integración con otros sistemas.

| Nº | Campo | Significado confirmado | Ejemplo | Observación |
| :---- | :---- | :---- | :---- | :---- |
| 1 | CÓDIGO | 5 dígitos pieza \+ 2 fábrica \+ 1 color | 71641052 | Clave principal |
| 2 | VEHICULO | Descripción del modelo | AUDI A4 1 94/00 B5 | Texto descriptivo |
| 3 | TP | Tipo de pieza (clasificación de precios) | 21 | Parabrisas, luneta, etc. |
| 4 | PIEZA | Descripción textual | PTA TRA IZQ | — |
| 5 | (sin uso definido) | Campo reservado / en desuso | — | El creador no recuerda su fin |
| 6 | IDEM1 | Código equivalente de otra pieza | 00000 | Vincula piezas similares |
| 7 | IDEM2 | Código de fábrica/proveedor | 059615 | Para pedidos a fábrica |
| 8 | VALOR1 | Precio de costo | 00063766,54 | Valor interno |
| 9 | CANT | Cantidad disponible (3 dígitos) | 002 | No puede ser negativo |
| 10 | ID\_EXTRA1 | Ubicación física (4 alfanuméricos) | A123 | Depósito o estantería |
| 11 | ID\_EXTRA2 | No definido / reservado | — | Sin uso actual |

Documento actualizado con base en la información recibida el 2 de octubre de 2025\.


aaaa

ejemplo de como luce el stock en el sistemaDOS



ejemplo del texto pero aclarando cada seccion:

    1                   2            3         4              5                      6              7             8         9 
 *codigo*          *vehiculo*      *TP*     * PIEZA  *      *sin uso definido  *   * IDEM1 *  *   Valor      *  CANTIDAD  * UBICACION FISICA  *   *     *     *
32944052   | RENAULT SANDERO 2 14 |   21  |  PTA DEL DER |          31944      |     331310  |  00033511,80  |001|        |9719 |


ejemplo del texto crudo : 32944052 RENAULT SANDERO 2 14                21 PTA DEL DER          31944 331310           00033511,80 001 9719




10349016 AUDI A4 4 2016-> B9                 01 PARABRISAS C/SEN     00000 10349            00250425,00 001 EE11 
10349066 AUDI A4 4 2016-> B9                 01 PARABRISAS C/SEN     00000 0051630          00265586,74 000      
10349076 AUDI A4 4 2016-> B9                 01 PARABRISAS C/SEN     00000                  00255348,70 000      
10350016 AUDI A3 3 13/20                     01 PSAS C/SENSOR        00000 10350            00212940,00 001 AL13 
10350027 AUDI A3 3 13/20                     01 PSAS C/SENSOR        00000 1378635 1409984  00257590,56 000      
10350057 AUDI A3 3 13/20                     01 PSAS C/SENSOR        00000 051530  051730   00221799,90 002 EB13 
10350067 AUDI A3 3 13/20                     01 PSAS C/SENSOR        00000 0051332 0051333  00195866,91 000      
