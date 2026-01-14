// Tipos de base de datos
export interface Almacen {
  id: string
  nombre: string
  tipo: 'deposito' | 'local'
  direccion?: string
  descripcion?: string
  activo: boolean
  created_at: Date
  updated_at: Date
}

export interface Producto {
  id: string
  codigo: string
  marca: string
  modelo: string
  año: string
  tipo: 'laminado' | 'templado' | 'acustico'
  vehiculo: 'auto' | 'camioneta' | 'suv' | 'camion' | 'moto'
  calidad: number
  precio: number
  descripcion: string
  especificaciones: {
    espesor: string
    dimensiones: string
    certificaciones: string[]
    instalacion: string
  }
  activo: boolean
  created_at: Date
  updated_at: Date
}

export interface Stock {
  id: string
  producto_id: string
  almacen_id: string
  cantidad: number
  stock_minimo: number
  stock_maximo?: number
  created_at: Date
  updated_at: Date
}

export interface MovimientoStock {
  id: string
  producto_id: string
  tipo_movimiento: 'ingreso' | 'egreso' | 'transferencia' | 'ajuste'
  cantidad: number
  almacen_origen_id?: string
  almacen_destino_id?: string
  motivo?: string
  usuario?: string
  fecha: Date
  referencia?: string
  notas?: string
}

// Tipos extendidos para el frontend
export interface ProductoConStock extends Producto {
  stock_total: number
  stock_reservado?: number
  stock_disponible?: number
  stock_por_almacen: Array<{
    almacen_id: string
    almacen_nombre: string
    almacen_tipo: 'deposito' | 'local'
    cantidad: number
    stock_minimo: number
    stock_maximo?: number
  }>
}

export interface MovimientoStockConDetalles extends MovimientoStock {
  producto: {
    codigo: string
    marca: string
    modelo: string
    año: string
  }
  almacen_origen?: {
    id: string
    nombre: string
    tipo: 'deposito' | 'local'
  }
  almacen_destino?: {
    id: string
    nombre: string
    tipo: 'deposito' | 'local'
  }
}

// Tipos para operaciones de stock
export interface OperacionStock {
  tipo: 'ingreso' | 'egreso' | 'transferencia' | 'ajuste'
  producto_id: string
  cantidad: number
  almacen_origen_id?: string
  almacen_destino_id?: string
  motivo?: string
  usuario?: string
  referencia?: string
  notas?: string
}

// Tipos para filtros y búsquedas
export interface FiltrosStock {
  almacen_id?: string
  tipo_producto?: 'laminado' | 'templado' | 'acustico'
  tipo_pieza?: string
  codigo_fabrica?: string
  calidad?: number
  vehiculo?: 'auto' | 'camioneta' | 'suv' | 'camion' | 'moto'
  marca?: string
  stock_bajo?: boolean
  busqueda?: string
}

export interface FiltrosMovimientos {
  producto_id?: string
  almacen_id?: string
  tipo_movimiento?: 'ingreso' | 'egreso' | 'transferencia' | 'ajuste'
  fecha_desde?: Date
  fecha_hasta?: Date
  usuario?: string
  referencia?: string
}

// Tipos para respuestas de API
export interface RespuestaAPI<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface RespuestaPaginada<T> extends RespuestaAPI<T> {
  pagination?: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

// Tipos para validaciones
export interface ValidacionStock {
  valido: boolean
  errores: string[]
  advertencias?: string[]
}

// Tipos para estadísticas
export interface EstadisticasStock {
  total_productos: number
  productos_sin_stock: number
  productos_stock_bajo: number
  valor_total_inventario: number
  movimientos_hoy: number
  movimientos_mes: number
}

// Tipos para Reservas
export type EstadoReserva = 'pendiente' | 'confirmada' | 'vencida' | 'cancelada'

export interface Reserva {
  id: string
  producto_id: string
  almacen_id: string
  cantidad: number
  cliente_nombre: string
  cliente_telefono: string
  cliente_email?: string
  vendedor: string
  estado: EstadoReserva
  fecha_reserva: Date
  fecha_vencimiento: Date
  fecha_confirmacion?: Date
  fecha_cancelacion?: Date
  notas?: string
  motivo_cancelacion?: string
  created_at: Date
  updated_at: Date
}

export interface ReservaConDetalles extends Reserva {
  producto: {
    id: string
    codigo: string
    marca: string
    modelo: string
    año: string
    tipo_pieza?: string
    vehiculo_descripcion?: string
  }
  almacen: {
    id: string
    nombre: string
    tipo: 'deposito' | 'local'
  }
}

export interface CrearReservaDTO {
  producto_id: string
  almacen_id: string
  cantidad: number
  cliente_nombre: string
  cliente_telefono: string
  cliente_email?: string
  vendedor: string
  horas_vigencia?: number // Por defecto 48 horas
  notas?: string
}

export interface ActualizarReservaDTO {
  estado?: EstadoReserva
  notas?: string
  motivo_cancelacion?: string
}

export interface FiltrosReservas {
  estado?: EstadoReserva
  almacen_id?: string
  vendedor?: string
  cliente_telefono?: string
  fecha_desde?: Date
  fecha_hasta?: Date
  vencidas?: boolean // Para buscar solo las vencidas
}

// Tipos para Transferencias
export type EstadoTransferencia = 'pendiente' | 'en_transito' | 'completada' | 'cancelada'

export interface Transferencia {
  id: string
  numero_transferencia: string
  producto_id: string
  almacen_origen_id: string
  almacen_destino_id: string
  cantidad: number
  estado: EstadoTransferencia
  motivo?: string
  notas?: string
  solicitante: string
  fecha_solicitud: Date
  fecha_inicio_transito?: Date
  fecha_completada?: Date
  fecha_cancelacion?: Date
  motivo_cancelacion?: string
  created_at: Date
  updated_at: Date
}

export interface TransferenciaConDetalles extends Transferencia {
  producto: {
    id: string
    codigo: string
    marca: string
    modelo: string
    año: string
    tipo_pieza?: string
    vehiculo_descripcion?: string
  }
  almacen_origen: {
    id: string
    nombre: string
    tipo: 'deposito' | 'local'
  }
  almacen_destino: {
    id: string
    nombre: string
    tipo: 'deposito' | 'local'
  }
}

export interface CrearTransferenciaDTO {
  producto_id: string
  almacen_origen_id: string
  almacen_destino_id: string
  cantidad: number
  motivo?: string
  notas?: string
  solicitante: string
}

export interface ActualizarTransferenciaDTO {
  estado?: EstadoTransferencia
  motivo_cancelacion?: string
  notas?: string
}

export interface FiltrosTransferencias {
  estado?: EstadoTransferencia
  almacen_origen_id?: string
  almacen_destino_id?: string
  producto_id?: string
  solicitante?: string
  fecha_desde?: Date
  fecha_hasta?: Date
}

// Tipos para Pedidos
export type EstadoPedido = 'borrador' | 'enviado' | 'confirmado' | 'cancelado'

export interface Pedido {
  id: string
  numero_pedido: string
  cliente_nombre: string
  cliente_telefono: string
  fecha_pedido: Date
  estado: EstadoPedido
  total: number
  notas?: string
  created_at: Date
  updated_at: Date
}

export interface PedidoDetalle {
  id: string
  pedido_id: string
  producto_id: string
  cantidad: number
  precio_unitario: number
  subtotal: number
  stock_glass: number
  disponible_fabrica: number
  notas?: string
  created_at: Date
}

export interface PedidoConDetalles extends Pedido {
  detalles: Array<PedidoDetalleConProducto>
}

export interface PedidoDetalleConProducto extends PedidoDetalle {
  producto: {
    id: string
    codigo: string
    marca: string
    modelo: string
    año: string
    tipo_pieza?: string
    vehiculo_descripcion?: string
  }
}

export interface CrearPedidoDTO {
  cliente_nombre: string
  cliente_telefono: string
  notas?: string
  detalles: Array<{
    producto_id: string
    cantidad: number
    precio_unitario: number
    stock_glass: number
    disponible_fabrica: number
    notas?: string
  }>
}

export interface ActualizarPedidoDTO {
  estado?: EstadoPedido
  notas?: string
}

export interface FiltrosPedidos {
  estado?: EstadoPedido
  cliente_nombre?: string
  cliente_telefono?: string
  fecha_desde?: Date
  fecha_hasta?: Date
}
