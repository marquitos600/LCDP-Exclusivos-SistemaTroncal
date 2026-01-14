-- Migración: Crear tabla de reservas
-- Fecha: 2025-12-08
-- Descripción: Sistema de reservas de productos para clientes

CREATE TABLE IF NOT EXISTS reservas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  producto_id UUID NOT NULL REFERENCES productos(id) ON DELETE RESTRICT,
  almacen_id UUID NOT NULL REFERENCES almacenes(id) ON DELETE RESTRICT,
  cantidad INTEGER NOT NULL CHECK (cantidad > 0),

  -- Datos del cliente
  cliente_nombre VARCHAR(255) NOT NULL,
  cliente_telefono VARCHAR(50) NOT NULL,
  cliente_email VARCHAR(255),

  -- Control de reserva
  vendedor VARCHAR(255) NOT NULL,
  estado VARCHAR(20) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'confirmada', 'vencida', 'cancelada')),

  -- Fechas
  fecha_reserva TIMESTAMP NOT NULL DEFAULT NOW(),
  fecha_vencimiento TIMESTAMP NOT NULL,
  fecha_confirmacion TIMESTAMP,
  fecha_cancelacion TIMESTAMP,

  -- Información adicional
  notas TEXT,
  motivo_cancelacion TEXT,

  -- Auditoría
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Índices para mejorar búsquedas
CREATE INDEX idx_reservas_producto ON reservas(producto_id);
CREATE INDEX idx_reservas_almacen ON reservas(almacen_id);
CREATE INDEX idx_reservas_estado ON reservas(estado);
CREATE INDEX idx_reservas_fecha_vencimiento ON reservas(fecha_vencimiento);
CREATE INDEX idx_reservas_cliente_telefono ON reservas(cliente_telefono);

-- Trigger para actualizar updated_at
CREATE OR REPLACE FUNCTION actualizar_updated_at_reservas()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_actualizar_updated_at_reservas
  BEFORE UPDATE ON reservas
  FOR EACH ROW
  EXECUTE FUNCTION actualizar_updated_at_reservas();

-- Comentarios
COMMENT ON TABLE reservas IS 'Reservas de productos para clientes';
COMMENT ON COLUMN reservas.estado IS 'Estados: pendiente (apartado), confirmada (cliente confirmó), vencida (expiró tiempo), cancelada (cliente o vendedor canceló)';
COMMENT ON COLUMN reservas.fecha_vencimiento IS 'Fecha límite para que el cliente confirme o retire el producto';
