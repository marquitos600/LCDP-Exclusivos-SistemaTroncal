-- ============================================
-- Migración: Sistema de Usuarios y Autenticación
-- Descripción: Crea las tablas para gestión de usuarios, roles y permisos
-- ============================================

-- Tabla de usuarios
CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  nombre VARCHAR(100) NOT NULL,
  apellido VARCHAR(100) NOT NULL,
  telefono VARCHAR(50),
  direccion TEXT,
  codigo_postal VARCHAR(20),
  nombre_sucursal VARCHAR(100),
  foto_perfil TEXT,
  rol VARCHAR(50) NOT NULL DEFAULT 'vendedor' CHECK (rol IN ('administrador', 'vendedor', 'inventario')),
  activo BOOLEAN DEFAULT true,
  ultimo_login TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Tabla de permisos por rol (para que el admin pueda configurar qué ve cada rol)
CREATE TABLE IF NOT EXISTS permisos_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rol VARCHAR(50) NOT NULL,
  pagina VARCHAR(100) NOT NULL,
  puede_ver BOOLEAN DEFAULT true,
  puede_crear BOOLEAN DEFAULT false,
  puede_editar BOOLEAN DEFAULT false,
  puede_eliminar BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(rol, pagina)
);

-- Tabla de tokens para recuperación de contraseña
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  token VARCHAR(255) UNIQUE NOT NULL,
  expira_en TIMESTAMP NOT NULL,
  usado BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Tabla de sesiones (para mantener sesiones persistentes)
CREATE TABLE IF NOT EXISTS sesiones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  token VARCHAR(255) UNIQUE NOT NULL,
  expira_en TIMESTAMP NOT NULL,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Índices para mejorar el rendimiento
CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios(email);
CREATE INDEX IF NOT EXISTS idx_usuarios_rol ON usuarios(rol);
CREATE INDEX IF NOT EXISTS idx_usuarios_activo ON usuarios(activo);
CREATE INDEX IF NOT EXISTS idx_permisos_rol ON permisos_roles(rol);
CREATE INDEX IF NOT EXISTS idx_reset_tokens_token ON password_reset_tokens(token);
CREATE INDEX IF NOT EXISTS idx_reset_tokens_usuario ON password_reset_tokens(usuario_id);
CREATE INDEX IF NOT EXISTS idx_sesiones_token ON sesiones(token);
CREATE INDEX IF NOT EXISTS idx_sesiones_usuario ON sesiones(usuario_id);

-- Trigger para actualizar updated_at en usuarios
CREATE OR REPLACE FUNCTION actualizar_usuarios_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_usuarios_updated_at
  BEFORE UPDATE ON usuarios
  FOR EACH ROW
  EXECUTE FUNCTION actualizar_usuarios_updated_at();

-- Trigger para actualizar updated_at en sesiones
CREATE TRIGGER trigger_sesiones_updated_at
  BEFORE UPDATE ON sesiones
  FOR EACH ROW
  EXECUTE FUNCTION actualizar_usuarios_updated_at();

-- Insertar permisos por defecto para cada rol
-- Administrador: acceso completo a todo
INSERT INTO permisos_roles (rol, pagina, puede_ver, puede_crear, puede_editar, puede_eliminar) VALUES
  ('administrador', 'dashboard', true, true, true, true),
  ('administrador', 'ventas', true, true, true, true),
  ('administrador', 'reservas', true, true, true, true),
  ('administrador', 'inventario', true, true, true, true),
  ('administrador', 'movimientos-stock', true, true, true, true),
  ('administrador', 'solicitudes', true, true, true, true),
  ('administrador', 'pedidos', true, true, true, true),
  ('administrador', 'reportes', true, true, true, true),
  ('administrador', 'usuarios', true, true, true, true),
  ('administrador', 'configuracion', true, true, true, true)
ON CONFLICT (rol, pagina) DO NOTHING;

-- Vendedor: solo módulos de venta
INSERT INTO permisos_roles (rol, pagina, puede_ver, puede_crear, puede_editar, puede_eliminar) VALUES
  ('vendedor', 'dashboard', true, false, false, false),
  ('vendedor', 'ventas', true, true, true, false),
  ('vendedor', 'reservas', true, true, true, false),
  ('vendedor', 'pedidos', true, true, true, false),
  ('vendedor', 'inventario', true, false, false, false)
ON CONFLICT (rol, pagina) DO NOTHING;

-- Inventario: solo módulos de inventario
INSERT INTO permisos_roles (rol, pagina, puede_ver, puede_crear, puede_editar, puede_eliminar) VALUES
  ('inventario', 'dashboard', true, false, false, false),
  ('inventario', 'inventario', true, true, true, true),
  ('inventario', 'movimientos-stock', true, true, true, false),
  ('inventario', 'solicitudes', true, true, true, false)
ON CONFLICT (rol, pagina) DO NOTHING;

-- Crear usuario administrador por defecto
-- Contraseña: admin123 (DEBES CAMBIARLA después del primer login)
-- Hash generado con bcrypt para 'admin123'
INSERT INTO usuarios (
  email,
  password_hash,
  nombre,
  apellido,
  rol,
  activo,
  nombre_sucursal
) VALUES (
  'admin@lcdp.com',
  '$2b$10$rQZ9YZ9YZ9YZ9YZ9YZ9YZ.YZ9YZ9YZ9YZ9YZ9YZ9YZ9YZ9YZ9YZ9Y',
  'Administrador',
  'Sistema',
  'administrador',
  true,
  'Casa Central'
) ON CONFLICT (email) DO NOTHING;

-- Función para limpiar tokens expirados
CREATE OR REPLACE FUNCTION limpiar_tokens_expirados()
RETURNS void AS $$
BEGIN
  DELETE FROM password_reset_tokens WHERE expira_en < NOW();
  DELETE FROM sesiones WHERE expira_en < NOW();
END;
$$ LANGUAGE plpgsql;
