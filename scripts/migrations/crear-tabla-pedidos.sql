-- ============================================
-- Migración: Sistema de Pedidos
-- Descripción: Crea las tablas para el sistema de pedidos a proveedores/fábricas
-- ============================================

-- Tabla principal de pedidos
CREATE TABLE IF NOT EXISTS pedidos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_pedido VARCHAR(50) UNIQUE NOT NULL,
  cliente_nombre VARCHAR(255) NOT NULL,
  cliente_telefono VARCHAR(50) NOT NULL,
  fecha_pedido TIMESTAMP NOT NULL DEFAULT NOW(),
  estado VARCHAR(20) NOT NULL DEFAULT 'borrador' CHECK (estado IN ('borrador', 'enviado', 'confirmado', 'cancelado')),
  total DECIMAL(10, 2) DEFAULT 0,
  notas TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Tabla de detalles de pedidos (líneas de pedido)
CREATE TABLE IF NOT EXISTS pedidos_detalle (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id UUID NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  producto_id UUID NOT NULL REFERENCES productos(id) ON DELETE RESTRICT,
  cantidad INTEGER NOT NULL CHECK (cantidad > 0),
  precio_unitario DECIMAL(10, 2) NOT NULL,
  subtotal DECIMAL(10, 2) NOT NULL,
  stock_glass INTEGER DEFAULT 0,
  disponible_fabrica INTEGER DEFAULT 0,
  notas TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Índices para mejorar el rendimiento
CREATE INDEX IF NOT EXISTS idx_pedidos_fecha ON pedidos(fecha_pedido DESC);
CREATE INDEX IF NOT EXISTS idx_pedidos_estado ON pedidos(estado);
CREATE INDEX IF NOT EXISTS idx_pedidos_cliente ON pedidos(cliente_nombre);
CREATE INDEX IF NOT EXISTS idx_pedidos_detalle_pedido ON pedidos_detalle(pedido_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_detalle_producto ON pedidos_detalle(producto_id);

-- Trigger para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION actualizar_pedidos_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_pedidos_updated_at
  BEFORE UPDATE ON pedidos
  FOR EACH ROW
  EXECUTE FUNCTION actualizar_pedidos_updated_at();

-- Función para generar número de pedido automáticamente (PED-YYYY-XXX)
CREATE OR REPLACE FUNCTION generar_numero_pedido()
RETURNS VARCHAR AS $$
DECLARE
  año VARCHAR(4);
  contador INTEGER;
  numero VARCHAR(50);
BEGIN
  año := TO_CHAR(NOW(), 'YYYY');

  SELECT COUNT(*) + 1 INTO contador
  FROM pedidos
  WHERE TO_CHAR(fecha_pedido, 'YYYY') = año;

  numero := 'PED-' || año || '-' || LPAD(contador::TEXT, 3, '0');

  RETURN numero;
END;
$$ LANGUAGE plpgsql;

-- Función para actualizar el total del pedido
CREATE OR REPLACE FUNCTION actualizar_total_pedido()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE pedidos
  SET total = (
    SELECT COALESCE(SUM(subtotal), 0)
    FROM pedidos_detalle
    WHERE pedido_id = COALESCE(NEW.pedido_id, OLD.pedido_id)
  )
  WHERE id = COALESCE(NEW.pedido_id, OLD.pedido_id);

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger para actualizar total cuando se modifica el detalle
CREATE TRIGGER trigger_actualizar_total_insert
  AFTER INSERT ON pedidos_detalle
  FOR EACH ROW
  EXECUTE FUNCTION actualizar_total_pedido();

CREATE TRIGGER trigger_actualizar_total_update
  AFTER UPDATE ON pedidos_detalle
  FOR EACH ROW
  EXECUTE FUNCTION actualizar_total_pedido();

CREATE TRIGGER trigger_actualizar_total_delete
  AFTER DELETE ON pedidos_detalle
  FOR EACH ROW
  EXECUTE FUNCTION actualizar_total_pedido();

-- Constraint para limitar máximo 14 líneas por pedido
CREATE OR REPLACE FUNCTION verificar_max_lineas_pedido()
RETURNS TRIGGER AS $$
DECLARE
  cantidad_lineas INTEGER;
BEGIN
  SELECT COUNT(*) INTO cantidad_lineas
  FROM pedidos_detalle
  WHERE pedido_id = NEW.pedido_id;

  IF cantidad_lineas >= 14 THEN
    RAISE EXCEPTION 'Un pedido no puede tener más de 14 líneas';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_verificar_max_lineas
  BEFORE INSERT ON pedidos_detalle
  FOR EACH ROW
  EXECUTE FUNCTION verificar_max_lineas_pedido();
