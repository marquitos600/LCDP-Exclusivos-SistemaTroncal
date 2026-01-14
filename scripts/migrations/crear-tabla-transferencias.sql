-- Crear tabla de transferencias entre almacenes
CREATE TABLE IF NOT EXISTS transferencias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_transferencia VARCHAR(50) UNIQUE NOT NULL,
  producto_id UUID NOT NULL REFERENCES productos(id) ON DELETE RESTRICT,
  almacen_origen_id UUID NOT NULL REFERENCES almacenes(id) ON DELETE RESTRICT,
  almacen_destino_id UUID NOT NULL REFERENCES almacenes(id) ON DELETE RESTRICT,
  cantidad INTEGER NOT NULL CHECK (cantidad > 0),
  estado VARCHAR(20) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'en_transito', 'completada', 'cancelada')),
  motivo VARCHAR(255),
  notas TEXT,
  solicitante VARCHAR(255) NOT NULL,
  fecha_solicitud TIMESTAMP NOT NULL DEFAULT NOW(),
  fecha_inicio_transito TIMESTAMP,
  fecha_completada TIMESTAMP,
  fecha_cancelacion TIMESTAMP,
  motivo_cancelacion TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),

  -- Constraint para evitar transferencia al mismo almacén
  CONSTRAINT diferentes_almacenes CHECK (almacen_origen_id != almacen_destino_id)
);

-- Índices para mejorar el rendimiento
CREATE INDEX idx_transferencias_producto ON transferencias(producto_id);
CREATE INDEX idx_transferencias_origen ON transferencias(almacen_origen_id);
CREATE INDEX idx_transferencias_destino ON transferencias(almacen_destino_id);
CREATE INDEX idx_transferencias_estado ON transferencias(estado);
CREATE INDEX idx_transferencias_fecha_solicitud ON transferencias(fecha_solicitud DESC);

-- Trigger para actualizar updated_at
CREATE OR REPLACE FUNCTION actualizar_updated_at_transferencias()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_actualizar_updated_at_transferencias
  BEFORE UPDATE ON transferencias
  FOR EACH ROW
  EXECUTE FUNCTION actualizar_updated_at_transferencias();

-- Función para generar número de transferencia automático
CREATE OR REPLACE FUNCTION generar_numero_transferencia()
RETURNS VARCHAR AS $$
DECLARE
  año VARCHAR(4);
  contador INTEGER;
  numero VARCHAR(50);
BEGIN
  año := TO_CHAR(NOW(), 'YYYY');

  -- Obtener el último contador del año actual
  SELECT COUNT(*) + 1 INTO contador
  FROM transferencias
  WHERE TO_CHAR(fecha_solicitud, 'YYYY') = año;

  -- Generar número con formato: TRANS-YYYY-XXX
  numero := 'TRANS-' || año || '-' || LPAD(contador::TEXT, 3, '0');

  RETURN numero;
END;
$$ LANGUAGE plpgsql;

-- Comentarios descriptivos
COMMENT ON TABLE transferencias IS 'Tabla de transferencias de productos entre almacenes con seguimiento de estado';
COMMENT ON COLUMN transferencias.estado IS 'Estados: pendiente (creada), en_transito (stock descontado de origen), completada (stock sumado a destino), cancelada';
COMMENT ON COLUMN transferencias.motivo IS 'Razón de la transferencia: venta, reposición, reorganización, etc.';
