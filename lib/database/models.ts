import pool from './connection'
import {
  Almacen,
  Producto,
  Stock,
  MovimientoStock,
  ProductoConStock,
  MovimientoStockConDetalles,
  OperacionStock,
  FiltrosStock,
  FiltrosMovimientos,
  ValidacionStock,
  Pedido,
  PedidoConDetalles,
  PedidoDetalle,
  CrearPedidoDTO,
  FiltrosPedidos
} from '../types/stock'

export class AlmacenModel {
  static async obtenerTodos(): Promise<Almacen[]> {
    const query = 'SELECT * FROM almacenes WHERE activo = true ORDER BY nombre'
    const result = await pool.query(query)
    return result.rows
  }

  static async obtenerPorId(id: string): Promise<Almacen | null> {
    const query = 'SELECT * FROM almacenes WHERE id = $1 AND activo = true'
    const result = await pool.query(query, [id])
    return result.rows[0] || null
  }
}

export class ProductoModel {
  static async obtenerTodos(filtros: FiltrosStock = {}, limit = 50, offset = 0, sortBy?: string, sortOrder: 'asc' | 'desc' = 'asc'): Promise<Producto[]> {
    let query = `
      SELECT p.* FROM productos p
      WHERE p.activo = true
    `
    const params: any[] = []
    let paramIndex = 1

    if (filtros.tipo_producto) {
      query += ` AND p.tipo = $${paramIndex}`
      params.push(filtros.tipo_producto)
      paramIndex++
    }

    if (filtros.vehiculo) {
      query += ` AND p.vehiculo = $${paramIndex}`
      params.push(filtros.vehiculo)
      paramIndex++
    }

    if (filtros.marca) {
      query += ` AND LOWER(p.marca) LIKE LOWER($${paramIndex})`
      params.push(`%${filtros.marca}%`)
      paramIndex++
    }

    if (filtros.busqueda) {
      query += ` AND (
        LOWER(p.marca) LIKE LOWER($${paramIndex}) OR
        LOWER(p.modelo) LIKE LOWER($${paramIndex}) OR
        LOWER(p.codigo) LIKE LOWER($${paramIndex}) OR
        LOWER(p.vehiculo_descripcion) LIKE LOWER($${paramIndex}) OR
        LOWER(p.pieza_descripcion) LIKE LOWER($${paramIndex}) OR
        p.año LIKE $${paramIndex}
      )`
      params.push(`%${filtros.busqueda}%`)
      paramIndex++
    }

    // Ordenar según parámetros o usar ordenamiento por defecto
    if (sortBy) {
      const sortFieldMap: Record<string, string> = {
        'tipo_pieza': 'p.tipo_pieza',
        'codigo_fabrica': 'p.codigo_fabrica',
        'calidad': 'p.calidad',
        'ubicacion_fisica': 'p.ubicacion_fisica'
      }

      const sqlField = sortFieldMap[sortBy] || 'p.marca'
      const direction = sortOrder.toUpperCase()

      query += ` ORDER BY ${sqlField} ${direction} NULLS LAST`
    } else {
      // Ordenar agrupando por familia de vehículo (marca + modelo base), luego por variantes específicas
      query += ` ORDER BY
        p.marca,
        -- Extraer familia base del modelo (sin números/años al final)
        REGEXP_REPLACE(p.modelo, '\\s+[0-9].*$', ''),
        -- Luego por modelo completo para agrupar variantes
        p.modelo,
        CAST(p.año AS INTEGER) NULLS LAST,
        p.vehiculo_descripcion`
    }

    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`
    params.push(limit, offset)

    const result = await pool.query(query, params)
    return result.rows
  }

  static async contarTodos(filtros: FiltrosStock = {}): Promise<number> {
    let query = `
      SELECT COUNT(*) as total FROM productos p
      WHERE p.activo = true
    `
    const params: any[] = []
    let paramIndex = 1

    if (filtros.tipo_producto) {
      query += ` AND p.tipo = $${paramIndex}`
      params.push(filtros.tipo_producto)
      paramIndex++
    }

    if (filtros.vehiculo) {
      query += ` AND p.vehiculo = $${paramIndex}`
      params.push(filtros.vehiculo)
      paramIndex++
    }

    if (filtros.marca) {
      query += ` AND LOWER(p.marca) LIKE LOWER($${paramIndex})`
      params.push(`%${filtros.marca}%`)
      paramIndex++
    }

    if (filtros.busqueda) {
      query += ` AND (
        LOWER(p.marca) LIKE LOWER($${paramIndex}) OR
        LOWER(p.modelo) LIKE LOWER($${paramIndex}) OR
        LOWER(p.codigo) LIKE LOWER($${paramIndex}) OR
        LOWER(p.vehiculo_descripcion) LIKE LOWER($${paramIndex}) OR
        LOWER(p.pieza_descripcion) LIKE LOWER($${paramIndex}) OR
        p.año LIKE $${paramIndex}
      )`
      params.push(`%${filtros.busqueda}%`)
      paramIndex++
    }

    const result = await pool.query(query, params)
    return parseInt(result.rows[0].total)
  }

  static async obtenerConStock(filtros: FiltrosStock = {}, limit = 50, offset = 0, sortBy?: string, sortOrder: 'asc' | 'desc' = 'asc'): Promise<ProductoConStock[]> {
    let query = `
      SELECT
        p.*,
        COALESCE(SUM(s.cantidad), 0) as stock_total,
        COALESCE(
          (SELECT SUM(r.cantidad)
           FROM reservas r
           WHERE r.producto_id = p.id
             AND r.estado IN ('pendiente', 'confirmada')),
          0
        ) as stock_reservado,
        json_agg(
          json_build_object(
            'almacen_id', a.id,
            'almacen_nombre', a.nombre,
            'almacen_tipo', a.tipo,
            'cantidad', COALESCE(s.cantidad, 0),
            'stock_minimo', COALESCE(s.stock_minimo, 0),
            'stock_maximo', s.stock_maximo
          ) ORDER BY a.tipo, a.nombre
        ) as stock_por_almacen
      FROM productos p
      LEFT JOIN stock s ON p.id = s.producto_id
      LEFT JOIN almacenes a ON s.almacen_id = a.id AND a.activo = true
      WHERE p.activo = true
    `

    const params: any[] = []
    let paramIndex = 1

    if (filtros.almacen_id) {
      query += ` AND (s.almacen_id = $${paramIndex} OR s.almacen_id IS NULL)`
      params.push(filtros.almacen_id)
      paramIndex++
    }

    if (filtros.tipo_producto) {
      query += ` AND p.tipo = $${paramIndex}`
      params.push(filtros.tipo_producto)
      paramIndex++
    }

    if (filtros.vehiculo) {
      query += ` AND p.vehiculo = $${paramIndex}`
      params.push(filtros.vehiculo)
      paramIndex++
    }

    if (filtros.marca) {
      query += ` AND LOWER(p.marca) LIKE LOWER($${paramIndex})`
      params.push(`%${filtros.marca}%`)
      paramIndex++
    }

    if (filtros.tipo_pieza) {
      query += ` AND p.tipo_pieza = $${paramIndex}`
      params.push(filtros.tipo_pieza)
      paramIndex++
    }

    if (filtros.codigo_fabrica) {
      query += ` AND p.codigo_fabrica = $${paramIndex}`
      params.push(filtros.codigo_fabrica)
      paramIndex++
    }

    if (filtros.calidad !== undefined && filtros.calidad !== null) {
      query += ` AND p.calidad = $${paramIndex}`
      params.push(filtros.calidad)
      paramIndex++
    }

    if (filtros.busqueda) {
      query += ` AND (
        LOWER(p.marca) LIKE LOWER($${paramIndex}) OR
        LOWER(p.modelo) LIKE LOWER($${paramIndex}) OR
        LOWER(p.codigo) LIKE LOWER($${paramIndex}) OR
        LOWER(p.vehiculo_descripcion) LIKE LOWER($${paramIndex}) OR
        LOWER(p.pieza_descripcion) LIKE LOWER($${paramIndex}) OR
        p.año LIKE $${paramIndex}
      )`
      params.push(`%${filtros.busqueda}%`)
      paramIndex++
    }

    query += ' GROUP BY p.id'

    if (filtros.stock_bajo) {
      query += ' HAVING COALESCE(SUM(s.cantidad), 0) <= 2'
    }

    // Ordenar según parámetros o usar ordenamiento por defecto
    if (sortBy) {
      // Mapear nombres de campos a columnas SQL válidas
      const sortFieldMap: Record<string, string> = {
        'tipo_pieza': 'p.tipo_pieza',
        'codigo_fabrica': 'p.codigo_fabrica',
        'calidad': 'p.calidad',
        'ubicacion_fisica': 'p.ubicacion_fisica'
      }

      const sqlField = sortFieldMap[sortBy] || 'p.marca'
      const direction = sortOrder.toUpperCase()

      query += ` ORDER BY ${sqlField} ${direction} NULLS LAST`
    } else {
      // Ordenar agrupando por familia de vehículo (marca + modelo base), luego por variantes específicas
      query += ` ORDER BY
        p.marca,
        -- Extraer familia base del modelo (sin números/años al final)
        REGEXP_REPLACE(p.modelo, '\\s+[0-9].*$', ''),
        -- Luego por modelo completo para agrupar variantes
        p.modelo,
        CAST(p.año AS INTEGER) NULLS LAST,
        p.vehiculo_descripcion`
    }

    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`
    params.push(limit, offset)

    const result = await pool.query(query, params)
    return result.rows
  }

  static async contarConStock(filtros: FiltrosStock = {}): Promise<number> {
    let query = `
      SELECT COUNT(DISTINCT p.id) as total
      FROM productos p
      LEFT JOIN stock s ON p.id = s.producto_id
      LEFT JOIN almacenes a ON s.almacen_id = a.id AND a.activo = true
      WHERE p.activo = true
    `

    const params: any[] = []
    let paramIndex = 1

    if (filtros.almacen_id) {
      query += ` AND (s.almacen_id = $${paramIndex} OR s.almacen_id IS NULL)`
      params.push(filtros.almacen_id)
      paramIndex++
    }

    if (filtros.tipo_producto) {
      query += ` AND p.tipo = $${paramIndex}`
      params.push(filtros.tipo_producto)
      paramIndex++
    }

    if (filtros.vehiculo) {
      query += ` AND p.vehiculo = $${paramIndex}`
      params.push(filtros.vehiculo)
      paramIndex++
    }

    if (filtros.marca) {
      query += ` AND LOWER(p.marca) LIKE LOWER($${paramIndex})`
      params.push(`%${filtros.marca}%`)
      paramIndex++
    }

    if (filtros.tipo_pieza) {
      query += ` AND p.tipo_pieza = $${paramIndex}`
      params.push(filtros.tipo_pieza)
      paramIndex++
    }

    if (filtros.codigo_fabrica) {
      query += ` AND p.codigo_fabrica = $${paramIndex}`
      params.push(filtros.codigo_fabrica)
      paramIndex++
    }

    if (filtros.calidad !== undefined && filtros.calidad !== null) {
      query += ` AND p.calidad = $${paramIndex}`
      params.push(filtros.calidad)
      paramIndex++
    }

    if (filtros.busqueda) {
      query += ` AND (
        LOWER(p.marca) LIKE LOWER($${paramIndex}) OR
        LOWER(p.modelo) LIKE LOWER($${paramIndex}) OR
        LOWER(p.codigo) LIKE LOWER($${paramIndex}) OR
        LOWER(p.vehiculo_descripcion) LIKE LOWER($${paramIndex}) OR
        LOWER(p.pieza_descripcion) LIKE LOWER($${paramIndex}) OR
        p.año LIKE $${paramIndex}
      )`
      params.push(`%${filtros.busqueda}%`)
      paramIndex++
    }

    if (filtros.stock_bajo) {
      query = `
        SELECT COUNT(*) as total FROM (
          SELECT p.id
          FROM productos p
          LEFT JOIN stock s ON p.id = s.producto_id
          LEFT JOIN almacenes a ON s.almacen_id = a.id AND a.activo = true
          WHERE p.activo = true
      `

      if (filtros.almacen_id) {
        query += ` AND (s.almacen_id = $1 OR s.almacen_id IS NULL)`
      }
      if (filtros.tipo_producto) {
        query += ` AND p.tipo = $${filtros.almacen_id ? 2 : 1}`
      }
      if (filtros.vehiculo) {
        query += ` AND p.vehiculo = $${params.length + 1}`
      }
      if (filtros.marca) {
        query += ` AND LOWER(p.marca) LIKE LOWER($${params.length + 1})`
      }
      if (filtros.busqueda) {
        const idx = params.length + 1
        query += ` AND (
          LOWER(p.marca) LIKE LOWER($${idx}) OR
          LOWER(p.modelo) LIKE LOWER($${idx}) OR
          LOWER(p.codigo) LIKE LOWER($${idx}) OR
          p.año LIKE $${idx}
        )`
      }

      query += ' GROUP BY p.id HAVING COALESCE(SUM(s.cantidad), 0) <= 2) as subq'
    }

    const result = await pool.query(query, params)
    return parseInt(result.rows[0].total)
  }

  static async obtenerPorId(id: string): Promise<Producto | null> {
    const query = 'SELECT * FROM productos WHERE id = $1 AND activo = true'
    const result = await pool.query(query, [id])
    return result.rows[0] || null
  }

  static async actualizarPrecio(id: string, precio: number): Promise<Producto | null> {
    const query = `
      UPDATE productos
      SET precio = $1
      WHERE id = $2 AND activo = true
      RETURNING *
    `
    const result = await pool.query(query, [precio, id])
    return result.rows[0] || null
  }
}

export class StockModel {
  static async obtenerPorProductoYAlmacen(producto_id: string, almacen_id: string): Promise<Stock | null> {
    const query = `
      SELECT * FROM stock
      WHERE producto_id = $1 AND almacen_id = $2
    `
    const result = await pool.query(query, [producto_id, almacen_id])
    return result.rows[0] || null
  }

  static async obtenerPorProducto(producto_id: string): Promise<Stock[]> {
    const query = `
      SELECT s.*, a.nombre as almacen_nombre, a.tipo as almacen_tipo
      FROM stock s
      JOIN almacenes a ON s.almacen_id = a.id
      WHERE s.producto_id = $1 AND a.activo = true
      ORDER BY a.tipo, a.nombre
    `
    const result = await pool.query(query, [producto_id])
    return result.rows
  }

  static async actualizar(producto_id: string, almacen_id: string, cantidad: number): Promise<Stock> {
    const query = `
      INSERT INTO stock (producto_id, almacen_id, cantidad)
      VALUES ($1, $2, $3)
      ON CONFLICT (producto_id, almacen_id)
      DO UPDATE SET
        cantidad = $3,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `
    const result = await pool.query(query, [producto_id, almacen_id, cantidad])
    return result.rows[0]
  }

  static async ajustar(producto_id: string, almacen_id: string, cantidad_nueva: number): Promise<Stock> {
    const query = `
      INSERT INTO stock (producto_id, almacen_id, cantidad)
      VALUES ($1, $2, $3)
      ON CONFLICT (producto_id, almacen_id)
      DO UPDATE SET
        cantidad = $3,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `
    const result = await pool.query(query, [producto_id, almacen_id, cantidad_nueva])
    return result.rows[0]
  }
}

export class MovimientoStockModel {
  static async crear(movimiento: OperacionStock): Promise<MovimientoStock> {
    const query = `
      INSERT INTO movimientos_stock (
        producto_id, tipo_movimiento, cantidad, almacen_origen_id,
        almacen_destino_id, motivo, usuario, referencia, notas
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `
    const result = await pool.query(query, [
      movimiento.producto_id,
      movimiento.tipo,
      movimiento.cantidad,
      movimiento.almacen_origen_id || null,
      movimiento.almacen_destino_id || null,
      movimiento.motivo || null,
      movimiento.usuario || null,
      movimiento.referencia || null,
      movimiento.notas || null
    ])
    return result.rows[0]
  }

  static async obtenerConDetalles(filtros: FiltrosMovimientos = {}, limit = 50, offset = 0): Promise<MovimientoStockConDetalles[]> {
    let query = `
      SELECT
        m.*,
        json_build_object(
          'codigo', p.codigo,
          'marca', p.marca,
          'modelo', p.modelo,
          'año', p.año
        ) as producto,
        json_build_object(
          'id', ao.id,
          'nombre', ao.nombre,
          'tipo', ao.tipo
        ) as almacen_origen,
        json_build_object(
          'id', ad.id,
          'nombre', ad.nombre,
          'tipo', ad.tipo
        ) as almacen_destino
      FROM movimientos_stock m
      JOIN productos p ON m.producto_id = p.id
      LEFT JOIN almacenes ao ON m.almacen_origen_id = ao.id
      LEFT JOIN almacenes ad ON m.almacen_destino_id = ad.id
      WHERE 1=1
    `

    const params: any[] = []
    let paramIndex = 1

    if (filtros.producto_id) {
      query += ` AND m.producto_id = $${paramIndex}`
      params.push(filtros.producto_id)
      paramIndex++
    }

    if (filtros.almacen_id) {
      query += ` AND (m.almacen_origen_id = $${paramIndex} OR m.almacen_destino_id = $${paramIndex})`
      params.push(filtros.almacen_id)
      paramIndex++
    }

    if (filtros.tipo_movimiento) {
      query += ` AND m.tipo_movimiento = $${paramIndex}`
      params.push(filtros.tipo_movimiento)
      paramIndex++
    }

    if (filtros.fecha_desde) {
      query += ` AND m.fecha >= $${paramIndex}`
      params.push(filtros.fecha_desde)
      paramIndex++
    }

    if (filtros.fecha_hasta) {
      query += ` AND m.fecha <= $${paramIndex}`
      params.push(filtros.fecha_hasta)
      paramIndex++
    }

    if (filtros.usuario) {
      query += ` AND LOWER(m.usuario) LIKE LOWER($${paramIndex})`
      params.push(`%${filtros.usuario}%`)
      paramIndex++
    }

    if (filtros.referencia) {
      query += ` AND LOWER(m.referencia) LIKE LOWER($${paramIndex})`
      params.push(`%${filtros.referencia}%`)
      paramIndex++
    }

    query += ` ORDER BY m.fecha DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`
    params.push(limit, offset)

    const result = await pool.query(query, params)
    return result.rows
  }
}

export class OperacionesStock {
  static async validarOperacion(operacion: OperacionStock): Promise<ValidacionStock> {
    const errores: string[] = []
    const advertencias: string[] = []

    // Validar que el producto existe
    const producto = await ProductoModel.obtenerPorId(operacion.producto_id)
    if (!producto) {
      errores.push('El producto no existe')
      return { valido: false, errores, advertencias }
    }

    // Validar cantidad positiva
    if (operacion.cantidad <= 0) {
      errores.push('La cantidad debe ser mayor a 0')
    }

    // Validaciones específicas por tipo de operación
    switch (operacion.tipo) {
      case 'egreso':
        if (!operacion.almacen_origen_id) {
          errores.push('Se requiere almacén de origen para egreso')
        } else {
          const stockActual = await StockModel.obtenerPorProductoYAlmacen(
            operacion.producto_id,
            operacion.almacen_origen_id
          )
          if (!stockActual || stockActual.cantidad < operacion.cantidad) {
            errores.push('Stock insuficiente para realizar el egreso')
          }
        }
        break

      case 'transferencia':
        if (!operacion.almacen_origen_id || !operacion.almacen_destino_id) {
          errores.push('Se requieren almacén de origen y destino para transferencia')
        } else if (operacion.almacen_origen_id === operacion.almacen_destino_id) {
          errores.push('El almacén de origen y destino deben ser diferentes')
        } else {
          const stockOrigen = await StockModel.obtenerPorProductoYAlmacen(
            operacion.producto_id,
            operacion.almacen_origen_id
          )
          if (!stockOrigen || stockOrigen.cantidad < operacion.cantidad) {
            errores.push('Stock insuficiente en almacén de origen')
          }
        }
        break

      case 'ingreso':
        if (!operacion.almacen_destino_id) {
          errores.push('Se requiere almacén de destino para ingreso')
        }
        break

      case 'ajuste':
        if (!operacion.almacen_destino_id) {
          errores.push('Se requiere almacén para ajuste')
        }
        break
    }

    // Validar que los almacenes existen
    if (operacion.almacen_origen_id) {
      const almacenOrigen = await AlmacenModel.obtenerPorId(operacion.almacen_origen_id)
      if (!almacenOrigen) {
        errores.push('El almacén de origen no existe')
      }
    }

    if (operacion.almacen_destino_id) {
      const almacenDestino = await AlmacenModel.obtenerPorId(operacion.almacen_destino_id)
      if (!almacenDestino) {
        errores.push('El almacén de destino no existe')
      }
    }

    return {
      valido: errores.length === 0,
      errores,
      advertencias
    }
  }

  static async ejecutarOperacion(operacion: OperacionStock): Promise<MovimientoStock> {
    const client = await pool.connect()

    try {
      await client.query('BEGIN')

      // Crear el movimiento
      const movimiento = await MovimientoStockModel.crear(operacion)

      // Actualizar stock según el tipo de operación
      switch (operacion.tipo) {
        case 'ingreso':
          if (operacion.almacen_destino_id) {
            const stockActual = await StockModel.obtenerPorProductoYAlmacen(
              operacion.producto_id,
              operacion.almacen_destino_id
            )
            const nuevaCantidad = (stockActual?.cantidad || 0) + operacion.cantidad
            await StockModel.actualizar(operacion.producto_id, operacion.almacen_destino_id, nuevaCantidad)
          }
          break

        case 'egreso':
          if (operacion.almacen_origen_id) {
            const stockActual = await StockModel.obtenerPorProductoYAlmacen(
              operacion.producto_id,
              operacion.almacen_origen_id
            )
            const nuevaCantidad = (stockActual?.cantidad || 0) - operacion.cantidad
            await StockModel.actualizar(operacion.producto_id, operacion.almacen_origen_id, nuevaCantidad)
          }
          break

        case 'transferencia':
          if (operacion.almacen_origen_id && operacion.almacen_destino_id) {
            // Reducir stock en origen
            const stockOrigen = await StockModel.obtenerPorProductoYAlmacen(
              operacion.producto_id,
              operacion.almacen_origen_id
            )
            const nuevaCantidadOrigen = (stockOrigen?.cantidad || 0) - operacion.cantidad
            await StockModel.actualizar(operacion.producto_id, operacion.almacen_origen_id, nuevaCantidadOrigen)

            // Aumentar stock en destino
            const stockDestino = await StockModel.obtenerPorProductoYAlmacen(
              operacion.producto_id,
              operacion.almacen_destino_id
            )
            const nuevaCantidadDestino = (stockDestino?.cantidad || 0) + operacion.cantidad
            await StockModel.actualizar(operacion.producto_id, operacion.almacen_destino_id, nuevaCantidadDestino)
          }
          break

        case 'ajuste':
          if (operacion.almacen_destino_id) {
            await StockModel.ajustar(operacion.producto_id, operacion.almacen_destino_id, operacion.cantidad)
          }
          break
      }

      await client.query('COMMIT')
      return movimiento

    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }
}

// ============================================
// MODELO DE RESERVAS
// ============================================

export class ReservaModel {
  /**
   * Crear una nueva reserva
   */
  static async crear(data: {
    producto_id: string
    almacen_id: string
    cantidad: number
    cliente_nombre: string
    cliente_telefono: string
    cliente_email?: string
    vendedor: string
    horas_vigencia?: number
    notas?: string
  }) {
    const horasVigencia = data.horas_vigencia || 48
    const fechaVencimiento = new Date()
    fechaVencimiento.setHours(fechaVencimiento.getHours() + horasVigencia)

    const query = `
      INSERT INTO reservas (
        producto_id,
        almacen_id,
        cantidad,
        cliente_nombre,
        cliente_telefono,
        cliente_email,
        vendedor,
        estado,
        fecha_vencimiento,
        notas
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'pendiente', $8, $9)
      RETURNING *
    `

    const values = [
      data.producto_id,
      data.almacen_id,
      data.cantidad,
      data.cliente_nombre,
      data.cliente_telefono,
      data.cliente_email,
      data.vendedor,
      fechaVencimiento,
      data.notas
    ]

    const result = await pool.query(query, values)
    return result.rows[0]
  }

  /**
   * Obtener reservas con filtros
   */
  static async obtener(filtros: {
    estado?: string
    almacen_id?: string
    vendedor?: string
    cliente_telefono?: string
    incluir_vencidas?: boolean
  } = {}) {
    let query = `
      SELECT
        r.*,
        json_build_object(
          'id', p.id,
          'codigo', p.codigo,
          'marca', p.marca,
          'modelo', p.modelo,
          'año', p.año,
          'tipo_pieza', p.tipo_pieza,
          'vehiculo_descripcion', p.vehiculo_descripcion
        ) as producto,
        json_build_object(
          'id', a.id,
          'nombre', a.nombre,
          'tipo', a.tipo
        ) as almacen
      FROM reservas r
      INNER JOIN productos p ON r.producto_id = p.id
      INNER JOIN almacenes a ON r.almacen_id = a.id
      WHERE 1=1
    `

    const values: any[] = []
    let paramIndex = 1

    if (filtros.estado) {
      query += ` AND r.estado = $${paramIndex}`
      values.push(filtros.estado)
      paramIndex++
    }

    if (filtros.almacen_id) {
      query += ` AND r.almacen_id = $${paramIndex}`
      values.push(filtros.almacen_id)
      paramIndex++
    }

    if (filtros.vendedor) {
      query += ` AND r.vendedor = $${paramIndex}`
      values.push(filtros.vendedor)
      paramIndex++
    }

    if (filtros.cliente_telefono) {
      query += ` AND r.cliente_telefono LIKE $${paramIndex}`
      values.push(`%${filtros.cliente_telefono}%`)
      paramIndex++
    }

    // Por defecto no mostrar las vencidas a menos que se pida explícitamente
    if (!filtros.incluir_vencidas) {
      query += ` AND r.estado != 'vencida'`
    }

    query += ` ORDER BY r.fecha_reserva DESC`

    const result = await pool.query(query, values)
    return result.rows
  }

  /**
   * Obtener una reserva por ID
   */
  static async obtenerPorId(id: string) {
    const query = `
      SELECT
        r.*,
        json_build_object(
          'id', p.id,
          'codigo', p.codigo,
          'marca', p.marca,
          'modelo', p.modelo,
          'año', p.año,
          'tipo_pieza', p.tipo_pieza,
          'vehiculo_descripcion', p.vehiculo_descripcion
        ) as producto,
        json_build_object(
          'id', a.id,
          'nombre', a.nombre,
          'tipo', a.tipo
        ) as almacen
      FROM reservas r
      INNER JOIN productos p ON r.producto_id = p.id
      INNER JOIN almacenes a ON r.almacen_id = a.id
      WHERE r.id = $1
    `

    const result = await pool.query(query, [id])
    return result.rows[0]
  }

  /**
   * Actualizar estado de una reserva
   */
  static async actualizarEstado(
    id: string,
    estado: 'pendiente' | 'confirmada' | 'vencida' | 'cancelada',
    motivo_cancelacion?: string
  ) {
    let query = `
      UPDATE reservas
      SET estado = $1,
          updated_at = NOW()
    `

    const values: any[] = [estado]
    let paramIndex = 2

    if (estado === 'confirmada') {
      query += `, fecha_confirmacion = NOW()`
    }

    if (estado === 'cancelada') {
      query += `, fecha_cancelacion = NOW()`
      if (motivo_cancelacion) {
        query += `, motivo_cancelacion = $${paramIndex}`
        values.push(motivo_cancelacion)
        paramIndex++
      }
    }

    query += ` WHERE id = $${paramIndex} RETURNING *`
    values.push(id)

    const result = await pool.query(query, values)
    return result.rows[0]
  }

  /**
   * Verificar reservas vencidas y marcarlas automáticamente
   */
  static async marcarVencidas() {
    const query = `
      UPDATE reservas
      SET estado = 'vencida',
          updated_at = NOW()
      WHERE estado = 'pendiente'
        AND fecha_vencimiento < NOW()
      RETURNING id
    `

    const result = await pool.query(query)
    return result.rows
  }

  /**
   * Obtener cantidad reservada de un producto en un almacén
   */
  static async obtenerCantidadReservada(producto_id: string, almacen_id: string) {
    const query = `
      SELECT COALESCE(SUM(cantidad), 0) as cantidad_reservada
      FROM reservas
      WHERE producto_id = $1
        AND almacen_id = $2
        AND estado IN ('pendiente', 'confirmada')
    `

    const result = await pool.query(query, [producto_id, almacen_id])
    return parseInt(result.rows[0].cantidad_reservada)
  }

  /**
   * Eliminar una reserva (solo si está cancelada o vencida)
   */
  static async eliminar(id: string) {
    const query = `
      DELETE FROM reservas
      WHERE id = $1
        AND estado IN ('cancelada', 'vencida')
      RETURNING id
    `

    const result = await pool.query(query, [id])
    return result.rows[0]
  }
}

// ============================================
// MODELO DE TRANSFERENCIAS
// ============================================

export class TransferenciaModel {
  /**
   * Crear una nueva transferencia
   */
  static async crear(data: {
    producto_id: string
    almacen_origen_id: string
    almacen_destino_id: string
    cantidad: number
    motivo?: string
    notas?: string
    solicitante: string
  }) {
    // Generar número de transferencia
    const numeroResult = await pool.query('SELECT generar_numero_transferencia() as numero')
    const numero_transferencia = numeroResult.rows[0].numero

    const query = `
      INSERT INTO transferencias (
        numero_transferencia,
        producto_id,
        almacen_origen_id,
        almacen_destino_id,
        cantidad,
        motivo,
        notas,
        solicitante,
        estado
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pendiente')
      RETURNING *
    `

    const values = [
      numero_transferencia,
      data.producto_id,
      data.almacen_origen_id,
      data.almacen_destino_id,
      data.cantidad,
      data.motivo || null,
      data.notas || null,
      data.solicitante
    ]

    const result = await pool.query(query, values)
    return result.rows[0]
  }

  /**
   * Obtener todas las transferencias con filtros opcionales
   */
  static async obtener(filtros?: {
    estado?: string
    almacen_origen_id?: string
    almacen_destino_id?: string
    producto_id?: string
    solicitante?: string
  }) {
    let query = `
      SELECT
        t.*,
        jsonb_build_object(
          'id', p.id,
          'codigo', p.codigo,
          'marca', p.marca,
          'modelo', p.modelo,
          'año', p.año,
          'tipo_pieza', p.tipo_pieza,
          'vehiculo_descripcion', p.vehiculo_descripcion
        ) as producto,
        jsonb_build_object(
          'id', ao.id,
          'nombre', ao.nombre,
          'tipo', ao.tipo
        ) as almacen_origen,
        jsonb_build_object(
          'id', ad.id,
          'nombre', ad.nombre,
          'tipo', ad.tipo
        ) as almacen_destino
      FROM transferencias t
      INNER JOIN productos p ON t.producto_id = p.id
      INNER JOIN almacenes ao ON t.almacen_origen_id = ao.id
      INNER JOIN almacenes ad ON t.almacen_destino_id = ad.id
      WHERE 1=1
    `

    const values: any[] = []
    let paramIndex = 1

    if (filtros?.estado) {
      query += ` AND t.estado = $${paramIndex}`
      values.push(filtros.estado)
      paramIndex++
    }

    if (filtros?.almacen_origen_id) {
      query += ` AND t.almacen_origen_id = $${paramIndex}`
      values.push(filtros.almacen_origen_id)
      paramIndex++
    }

    if (filtros?.almacen_destino_id) {
      query += ` AND t.almacen_destino_id = $${paramIndex}`
      values.push(filtros.almacen_destino_id)
      paramIndex++
    }

    if (filtros?.producto_id) {
      query += ` AND t.producto_id = $${paramIndex}`
      values.push(filtros.producto_id)
      paramIndex++
    }

    if (filtros?.solicitante) {
      query += ` AND t.solicitante ILIKE $${paramIndex}`
      values.push(`%${filtros.solicitante}%`)
      paramIndex++
    }

    query += ` ORDER BY t.fecha_solicitud DESC`

    const result = await pool.query(query, values)
    return result.rows
  }

  /**
   * Obtener una transferencia por ID con detalles completos
   */
  static async obtenerPorId(id: string) {
    const query = `
      SELECT
        t.*,
        jsonb_build_object(
          'id', p.id,
          'codigo', p.codigo,
          'marca', p.marca,
          'modelo', p.modelo,
          'año', p.año,
          'tipo_pieza', p.tipo_pieza,
          'vehiculo_descripcion', p.vehiculo_descripcion
        ) as producto,
        jsonb_build_object(
          'id', ao.id,
          'nombre', ao.nombre,
          'tipo', ao.tipo
        ) as almacen_origen,
        jsonb_build_object(
          'id', ad.id,
          'nombre', ad.nombre,
          'tipo', ad.tipo
        ) as almacen_destino
      FROM transferencias t
      INNER JOIN productos p ON t.producto_id = p.id
      INNER JOIN almacenes ao ON t.almacen_origen_id = ao.id
      INNER JOIN almacenes ad ON t.almacen_destino_id = ad.id
      WHERE t.id = $1
    `

    const result = await pool.query(query, [id])
    return result.rows[0]
  }

  /**
   * Iniciar transferencia (cambiar a estado en_transito y ejecutar egreso)
   */
  static async iniciarTransferencia(id: string) {
    const client = await pool.connect()

    try {
      await client.query('BEGIN')

      // Obtener la transferencia
      const transResult = await client.query('SELECT * FROM transferencias WHERE id = $1', [id])
      const transferencia = transResult.rows[0]

      if (!transferencia) {
        throw new Error('Transferencia no encontrada')
      }

      if (transferencia.estado !== 'pendiente') {
        throw new Error('Solo se pueden iniciar transferencias pendientes')
      }

      // Verificar stock disponible en origen
      const stockResult = await client.query(
        'SELECT cantidad FROM stock WHERE producto_id = $1 AND almacen_id = $2',
        [transferencia.producto_id, transferencia.almacen_origen_id]
      )

      const stockActual = stockResult.rows[0]?.cantidad || 0

      if (stockActual < transferencia.cantidad) {
        throw new Error(`Stock insuficiente en origen. Disponible: ${stockActual}, requerido: ${transferencia.cantidad}`)
      }

      // Ejecutar egreso del almacén origen
      const nuevaCantidadOrigen = stockActual - transferencia.cantidad
      await client.query(
        'UPDATE stock SET cantidad = $1, updated_at = NOW() WHERE producto_id = $2 AND almacen_id = $3',
        [nuevaCantidadOrigen, transferencia.producto_id, transferencia.almacen_origen_id]
      )

      // Registrar movimiento de stock
      await client.query(
        `INSERT INTO movimientos_stock (
          producto_id,
          tipo_movimiento,
          cantidad,
          almacen_origen_id,
          motivo,
          referencia,
          notas,
          usuario
        ) VALUES ($1, 'egreso', $2, $3, $4, $5, $6, $7)`,
        [
          transferencia.producto_id,
          transferencia.cantidad,
          transferencia.almacen_origen_id,
          transferencia.motivo || 'Transferencia iniciada',
          transferencia.numero_transferencia,
          `Transferencia ${transferencia.numero_transferencia} - Egreso de origen`,
          transferencia.solicitante
        ]
      )

      // Actualizar estado de transferencia
      const updateResult = await client.query(
        `UPDATE transferencias
         SET estado = 'en_transito',
             fecha_inicio_transito = NOW(),
             updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [id]
      )

      await client.query('COMMIT')
      return updateResult.rows[0]

    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }

  /**
   * Completar transferencia (cambiar a estado completada y ejecutar ingreso)
   */
  static async completarTransferencia(id: string) {
    const client = await pool.connect()

    try {
      await client.query('BEGIN')

      // Obtener la transferencia
      const transResult = await client.query('SELECT * FROM transferencias WHERE id = $1', [id])
      const transferencia = transResult.rows[0]

      if (!transferencia) {
        throw new Error('Transferencia no encontrada')
      }

      if (transferencia.estado !== 'en_transito') {
        throw new Error('Solo se pueden completar transferencias en tránsito')
      }

      // Obtener stock actual del destino
      const stockResult = await client.query(
        'SELECT cantidad FROM stock WHERE producto_id = $1 AND almacen_id = $2',
        [transferencia.producto_id, transferencia.almacen_destino_id]
      )

      const stockActual = stockResult.rows[0]?.cantidad || 0
      const nuevaCantidadDestino = stockActual + transferencia.cantidad

      // Si no existe stock en destino, crearlo
      if (stockResult.rows.length === 0) {
        await client.query(
          `INSERT INTO stock (producto_id, almacen_id, cantidad, stock_minimo)
           VALUES ($1, $2, $3, 1)`,
          [transferencia.producto_id, transferencia.almacen_destino_id, transferencia.cantidad]
        )
      } else {
        // Actualizar stock en destino
        await client.query(
          'UPDATE stock SET cantidad = $1, updated_at = NOW() WHERE producto_id = $2 AND almacen_id = $3',
          [nuevaCantidadDestino, transferencia.producto_id, transferencia.almacen_destino_id]
        )
      }

      // Registrar movimiento de stock
      await client.query(
        `INSERT INTO movimientos_stock (
          producto_id,
          tipo_movimiento,
          cantidad,
          almacen_destino_id,
          motivo,
          referencia,
          notas,
          usuario
        ) VALUES ($1, 'ingreso', $2, $3, $4, $5, $6, $7)`,
        [
          transferencia.producto_id,
          transferencia.cantidad,
          transferencia.almacen_destino_id,
          transferencia.motivo || 'Transferencia completada',
          transferencia.numero_transferencia,
          `Transferencia ${transferencia.numero_transferencia} - Ingreso a destino`,
          transferencia.solicitante
        ]
      )

      // Actualizar estado de transferencia
      const updateResult = await client.query(
        `UPDATE transferencias
         SET estado = 'completada',
             fecha_completada = NOW(),
             updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [id]
      )

      await client.query('COMMIT')
      return updateResult.rows[0]

    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }

  /**
   * Cancelar transferencia (solo si está pendiente)
   */
  static async cancelarTransferencia(id: string, motivo_cancelacion?: string) {
    const query = `
      UPDATE transferencias
      SET estado = 'cancelada',
          fecha_cancelacion = NOW(),
          motivo_cancelacion = $2,
          updated_at = NOW()
      WHERE id = $1
        AND estado = 'pendiente'
      RETURNING *
    `

    const result = await pool.query(query, [id, motivo_cancelacion || null])

    if (result.rows.length === 0) {
      throw new Error('Solo se pueden cancelar transferencias pendientes')
    }

    return result.rows[0]
  }

  /**
   * Obtener estadísticas de transferencias
   */
  static async obtenerEstadisticas() {
    const query = `
      SELECT
        COUNT(*) FILTER (WHERE estado = 'pendiente') as pendientes,
        COUNT(*) FILTER (WHERE estado = 'en_transito') as en_transito,
        COUNT(*) FILTER (WHERE estado = 'completada') as completadas,
        COUNT(*) FILTER (WHERE estado = 'cancelada') as canceladas,
        COUNT(*) as total
      FROM transferencias
    `

    const result = await pool.query(query)
    return result.rows[0]
  }
}

// ============================================
// MODELO DE PEDIDOS
// ============================================

export class PedidoModel {
  /**
   * Crear un nuevo pedido con sus detalles
   */
  static async crear(data: CrearPedidoDTO): Promise<Pedido> {
    const client = await pool.connect()

    try {
      await client.query('BEGIN')

      // Generar número de pedido
      const numeroResult = await client.query('SELECT generar_numero_pedido() as numero')
      const numero_pedido = numeroResult.rows[0].numero

      // Calcular total
      const total = data.detalles.reduce((sum, detalle) => {
        return sum + (detalle.precio_unitario * detalle.cantidad)
      }, 0)

      // Crear el pedido principal
      const pedidoQuery = `
        INSERT INTO pedidos (
          numero_pedido,
          cliente_nombre,
          cliente_telefono,
          total,
          notas,
          estado
        ) VALUES ($1, $2, $3, $4, $5, 'borrador')
        RETURNING *
      `

      const pedidoValues = [
        numero_pedido,
        data.cliente_nombre,
        data.cliente_telefono,
        total,
        data.notas || null
      ]

      const pedidoResult = await client.query(pedidoQuery, pedidoValues)
      const pedido = pedidoResult.rows[0]

      // Insertar los detalles del pedido
      for (const detalle of data.detalles) {
        const subtotal = detalle.precio_unitario * detalle.cantidad

        const detalleQuery = `
          INSERT INTO pedidos_detalle (
            pedido_id,
            producto_id,
            cantidad,
            precio_unitario,
            subtotal,
            stock_glass,
            disponible_fabrica,
            notas
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `

        const detalleValues = [
          pedido.id,
          detalle.producto_id,
          detalle.cantidad,
          detalle.precio_unitario,
          subtotal,
          detalle.stock_glass,
          detalle.disponible_fabrica,
          detalle.notas || null
        ]

        await client.query(detalleQuery, detalleValues)
      }

      await client.query('COMMIT')
      return pedido

    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }

  /**
   * Obtener todos los pedidos con filtros opcionales
   */
  static async obtener(filtros?: FiltrosPedidos): Promise<Pedido[]> {
    let query = `
      SELECT * FROM pedidos
      WHERE 1=1
    `

    const values: any[] = []
    let paramIndex = 1

    if (filtros?.estado) {
      query += ` AND estado = $${paramIndex}`
      values.push(filtros.estado)
      paramIndex++
    }

    if (filtros?.cliente_nombre) {
      query += ` AND LOWER(cliente_nombre) LIKE LOWER($${paramIndex})`
      values.push(`%${filtros.cliente_nombre}%`)
      paramIndex++
    }

    if (filtros?.cliente_telefono) {
      query += ` AND cliente_telefono LIKE $${paramIndex}`
      values.push(`%${filtros.cliente_telefono}%`)
      paramIndex++
    }

    if (filtros?.fecha_desde) {
      query += ` AND fecha_pedido >= $${paramIndex}`
      values.push(filtros.fecha_desde)
      paramIndex++
    }

    if (filtros?.fecha_hasta) {
      query += ` AND fecha_pedido <= $${paramIndex}`
      values.push(filtros.fecha_hasta)
      paramIndex++
    }

    query += ` ORDER BY fecha_pedido DESC`

    const result = await pool.query(query, values)
    return result.rows
  }

  /**
   * Obtener un pedido por ID con todos sus detalles
   */
  static async obtenerPorId(id: string): Promise<PedidoConDetalles | null> {
    // Obtener el pedido principal
    const pedidoQuery = 'SELECT * FROM pedidos WHERE id = $1'
    const pedidoResult = await pool.query(pedidoQuery, [id])

    if (pedidoResult.rows.length === 0) {
      return null
    }

    const pedido = pedidoResult.rows[0]

    // Obtener los detalles con información de productos
    const detallesQuery = `
      SELECT
        pd.*,
        jsonb_build_object(
          'id', p.id,
          'codigo', p.codigo,
          'marca', p.marca,
          'modelo', p.modelo,
          'año', p.año,
          'tipo_pieza', p.tipo_pieza,
          'pieza_descripcion', p.pieza_descripcion,
          'codigo_fabrica', p.codigo_fabrica,
          'vehiculo_descripcion', p.vehiculo_descripcion
        ) as producto
      FROM pedidos_detalle pd
      INNER JOIN productos p ON pd.producto_id = p.id
      WHERE pd.pedido_id = $1
      ORDER BY pd.created_at
    `

    const detallesResult = await pool.query(detallesQuery, [id])

    return {
      ...pedido,
      detalles: detallesResult.rows
    }
  }

  /**
   * Actualizar estado de un pedido
   */
  static async actualizarEstado(id: string, estado: 'borrador' | 'enviado' | 'confirmado' | 'cancelado'): Promise<Pedido> {
    const query = `
      UPDATE pedidos
      SET estado = $1,
          updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `

    const result = await pool.query(query, [estado, id])

    if (result.rows.length === 0) {
      throw new Error('Pedido no encontrado')
    }

    return result.rows[0]
  }

  /**
   * Actualizar notas de un pedido
   */
  static async actualizarNotas(id: string, notas: string): Promise<Pedido> {
    const query = `
      UPDATE pedidos
      SET notas = $1,
          updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `

    const result = await pool.query(query, [notas, id])

    if (result.rows.length === 0) {
      throw new Error('Pedido no encontrado')
    }

    return result.rows[0]
  }

  /**
   * Eliminar un pedido (solo si está en estado borrador)
   */
  static async eliminar(id: string): Promise<void> {
    const query = `
      DELETE FROM pedidos
      WHERE id = $1 AND estado = 'borrador'
    `

    const result = await pool.query(query, [id])

    if (result.rowCount === 0) {
      throw new Error('Solo se pueden eliminar pedidos en estado borrador')
    }
  }

  /**
   * Obtener estadísticas de pedidos
   */
  static async obtenerEstadisticas() {
    const query = `
      SELECT
        COUNT(*) FILTER (WHERE estado = 'borrador') as borradores,
        COUNT(*) FILTER (WHERE estado = 'enviado') as enviados,
        COUNT(*) FILTER (WHERE estado = 'confirmado') as confirmados,
        COUNT(*) FILTER (WHERE estado = 'cancelado') as cancelados,
        COUNT(*) as total,
        COALESCE(SUM(total) FILTER (WHERE estado IN ('enviado', 'confirmado')), 0) as valor_total
      FROM pedidos
    `

    const result = await pool.query(query)
    return result.rows[0]
  }
}
