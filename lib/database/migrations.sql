-- Crear extensión UUID si no existe
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tabla de almacenes
CREATE TABLE IF NOT EXISTS almacenes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nombre VARCHAR(100) NOT NULL,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('deposito', 'local')),
  direccion TEXT,
  descripcion TEXT,
  activo BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de productos (parabrisas)
CREATE TABLE IF NOT EXISTS productos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  codigo VARCHAR(50) UNIQUE NOT NULL,

  -- Campos del sistema DOS
  codigo_pieza VARCHAR(5),  -- Primeros 5 dígitos del código
  codigo_fabrica VARCHAR(2),  -- Dígitos 6-7 del código
  codigo_color VARCHAR(1),  -- Dígito 8 del código
  vehiculo_descripcion VARCHAR(100),  -- VEHICULO completo del DOS
  tipo_pieza VARCHAR(2),  -- TP del sistema DOS (01, 21, 98, etc.)
  pieza_descripcion VARCHAR(100),  -- PIEZA del sistema DOS
  codigo_equivalente VARCHAR(5),  -- IDEM1
  codigo_proveedor VARCHAR(50),  -- IDEM2 (puede tener múltiples)
  precio_costo DECIMAL(12,2),  -- VALOR1 del DOS
  ubicacion_fisica VARCHAR(10),  -- ID_EXTRA1

  -- Campos originales (ahora opcionales para compatibilidad)
  marca VARCHAR(100),
  modelo VARCHAR(100),
  año VARCHAR(20),
  tipo VARCHAR(20) CHECK (tipo IN ('laminado', 'templado', 'acustico')),
  vehiculo VARCHAR(20) CHECK (vehiculo IN ('auto', 'camioneta', 'suv', 'camion', 'moto')),
  calidad INTEGER CHECK (calidad >= 1 AND calidad <= 10),
  precio DECIMAL(10,2),  -- Precio de venta (diferente al precio_costo)
  descripcion TEXT,
  especificaciones JSONB,
  activo BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de stock por producto y almacén
CREATE TABLE IF NOT EXISTS stock (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  producto_id UUID REFERENCES productos(id) ON DELETE CASCADE,
  almacen_id UUID REFERENCES almacenes(id) ON DELETE CASCADE,
  cantidad INTEGER NOT NULL DEFAULT 0 CHECK (cantidad >= 0),
  stock_minimo INTEGER DEFAULT 0,
  stock_maximo INTEGER DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(producto_id, almacen_id)
);

-- Tabla de movimientos de stock
CREATE TABLE IF NOT EXISTS movimientos_stock (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  producto_id UUID REFERENCES productos(id) ON DELETE CASCADE,
  tipo_movimiento VARCHAR(20) NOT NULL CHECK (tipo_movimiento IN ('ingreso', 'egreso', 'transferencia', 'ajuste')),
  cantidad INTEGER NOT NULL,
  almacen_origen_id UUID REFERENCES almacenes(id),
  almacen_destino_id UUID REFERENCES almacenes(id),
  motivo TEXT,
  usuario VARCHAR(100),
  fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  referencia VARCHAR(100),
  notas TEXT
);

-- Índices para mejorar performance
CREATE INDEX IF NOT EXISTS idx_productos_codigo ON productos(codigo);
CREATE INDEX IF NOT EXISTS idx_productos_marca_modelo ON productos(marca, modelo);
CREATE INDEX IF NOT EXISTS idx_productos_tipo_pieza ON productos(tipo_pieza);
CREATE INDEX IF NOT EXISTS idx_productos_codigo_equivalente ON productos(codigo_equivalente);
CREATE INDEX IF NOT EXISTS idx_productos_ubicacion ON productos(ubicacion_fisica);
CREATE INDEX IF NOT EXISTS idx_stock_producto_almacen ON stock(producto_id, almacen_id);
CREATE INDEX IF NOT EXISTS idx_movimientos_producto ON movimientos_stock(producto_id);
CREATE INDEX IF NOT EXISTS idx_movimientos_fecha ON movimientos_stock(fecha);
CREATE INDEX IF NOT EXISTS idx_movimientos_tipo ON movimientos_stock(tipo_movimiento);

-- Trigger para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_productos_updated_at BEFORE UPDATE ON productos
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_almacenes_updated_at BEFORE UPDATE ON almacenes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_stock_updated_at BEFORE UPDATE ON stock
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insertar datos iniciales de almacenes
INSERT INTO almacenes (nombre, tipo, direccion, descripcion) VALUES
('Depósito Central', 'deposito', 'Av. Industrial 1234, Buenos Aires', 'Almacén principal para stock de respaldo'),
('Local Centro', 'local', 'Av. Corrientes 5678, Buenos Aires', 'Local de venta al público en el centro')
ON CONFLICT DO NOTHING;

-- Insertar productos de ejemplo
INSERT INTO productos (codigo, marca, modelo, año, tipo, vehiculo, calidad, precio, descripcion, especificaciones) VALUES
('PAR-TOY-COR-2020-001', 'Toyota', 'Corolla', '2020-2023', 'laminado', 'auto', 9, 45000.00, 'Parabrisas laminado original para Toyota Corolla 2020-2023',
 '{"espesor": "6.38mm", "dimensiones": "1420x980mm", "certificaciones": ["DOT", "ECE", "INMETRO"], "instalacion": "Adhesivo estructural PU"}'),
('PAR-FOR-RAN-2019-002', 'Ford', 'Ranger', '2019-2023', 'laminado', 'camioneta', 8, 52000.00, 'Parabrisas laminado para Ford Ranger 2019-2023',
 '{"espesor": "6.38mm", "dimensiones": "1380x850mm", "certificaciones": ["DOT", "ECE"], "instalacion": "Adhesivo estructural PU"}'),
('PAR-CHE-ONI-2021-003', 'Chevrolet', 'Onix', '2021-2023', 'laminado', 'auto', 7, 38000.00, 'Parabrisas laminado para Chevrolet Onix 2021-2023',
 '{"espesor": "5.76mm", "dimensiones": "1350x920mm", "certificaciones": ["DOT", "INMETRO"], "instalacion": "Adhesivo estructural PU"}'),
('PAR-VW-AMA-2020-004', 'Volkswagen', 'Amarok', '2020-2023', 'laminado', 'camioneta', 9, 58000.00, 'Parabrisas laminado premium para Volkswagen Amarok 2020-2023',
 '{"espesor": "6.38mm", "dimensiones": "1450x900mm", "certificaciones": ["DOT", "ECE", "INMETRO"], "instalacion": "Adhesivo estructural PU"}'),
('PAR-HON-CIV-2022-005', 'Honda', 'Civic', '2022-2023', 'acustico', 'auto', 10, 65000.00, 'Parabrisas acústico premium para Honda Civic 2022-2023',
 '{"espesor": "6.76mm", "dimensiones": "1400x950mm", "certificaciones": ["DOT", "ECE", "INMETRO", "ISO"], "instalacion": "Adhesivo estructural PU con primer"}')
ON CONFLICT DO NOTHING;

-- Insertar stock inicial
DO $$
DECLARE
    deposito_id UUID;
    local_id UUID;
    producto_record RECORD;
BEGIN
    -- Obtener IDs de almacenes
    SELECT id INTO deposito_id FROM almacenes WHERE tipo = 'deposito' LIMIT 1;
    SELECT id INTO local_id FROM almacenes WHERE tipo = 'local' LIMIT 1;

    -- Insertar stock para cada producto
    FOR producto_record IN SELECT id FROM productos LOOP
        INSERT INTO stock (producto_id, almacen_id, cantidad, stock_minimo) VALUES
            (producto_record.id, deposito_id, FLOOR(random() * 20) + 5, 3),  -- Stock aleatorio entre 5-25 en depósito
            (producto_record.id, local_id, FLOOR(random() * 5) + 0, 1)        -- Stock aleatorio entre 0-5 en local
        ON CONFLICT DO NOTHING;
    END LOOP;
END $$;
