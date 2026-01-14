import pool from './connection'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import {
  Usuario,
  UsuarioConPassword,
  CrearUsuarioDTO,
  ActualizarUsuarioDTO,
  LoginDTO,
  PermisoRol,
  ActualizarPermisoDTO,
  PasswordResetToken,
  Sesion,
  Rol,
  FiltrosUsuarios
} from '../types/auth'

const SALT_ROUNDS = 10
const SESSION_EXPIRY_DAYS = 30 // 30 días para sesiones persistentes
const RESET_TOKEN_EXPIRY_HOURS = 24 // 24 horas para tokens de recuperación

// ============================================
// MODELO DE USUARIOS
// ============================================

export class UsuarioModel {
  /**
   * Obtener todos los usuarios con filtros opcionales
   */
  static async obtener(filtros?: FiltrosUsuarios): Promise<Usuario[]> {
    let query = `
      SELECT
        id, email, nombre, apellido, telefono, direccion,
        codigo_postal, nombre_sucursal, foto_perfil, rol,
        activo, ultimo_login, created_at, updated_at
      FROM usuarios
      WHERE 1=1
    `

    const values: any[] = []
    let paramIndex = 1

    if (filtros?.rol) {
      query += ` AND rol = $${paramIndex}`
      values.push(filtros.rol)
      paramIndex++
    }

    if (filtros?.activo !== undefined) {
      query += ` AND activo = $${paramIndex}`
      values.push(filtros.activo)
      paramIndex++
    }

    if (filtros?.nombre_sucursal) {
      query += ` AND nombre_sucursal = $${paramIndex}`
      values.push(filtros.nombre_sucursal)
      paramIndex++
    }

    if (filtros?.busqueda) {
      query += ` AND (
        LOWER(nombre) LIKE LOWER($${paramIndex}) OR
        LOWER(apellido) LIKE LOWER($${paramIndex}) OR
        LOWER(email) LIKE LOWER($${paramIndex})
      )`
      values.push(`%${filtros.busqueda}%`)
      paramIndex++
    }

    query += ` ORDER BY created_at DESC`

    const result = await pool.query(query, values)
    return result.rows
  }

  /**
   * Obtener un usuario por ID
   */
  static async obtenerPorId(id: string): Promise<Usuario | null> {
    const query = `
      SELECT
        id, email, nombre, apellido, telefono, direccion,
        codigo_postal, nombre_sucursal, foto_perfil, rol,
        activo, ultimo_login, created_at, updated_at
      FROM usuarios
      WHERE id = $1
    `

    const result = await pool.query(query, [id])
    return result.rows[0] || null
  }

  /**
   * Obtener un usuario por email (incluye password_hash para autenticación)
   */
  static async obtenerPorEmail(email: string): Promise<UsuarioConPassword | null> {
    const query = `
      SELECT * FROM usuarios WHERE email = $1
    `

    const result = await pool.query(query, [email])
    return result.rows[0] || null
  }

  /**
   * Crear un nuevo usuario
   */
  static async crear(data: CrearUsuarioDTO): Promise<Usuario> {
    const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS)

    const query = `
      INSERT INTO usuarios (
        email, password_hash, nombre, apellido, telefono,
        direccion, codigo_postal, nombre_sucursal, foto_perfil, rol
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING
        id, email, nombre, apellido, telefono, direccion,
        codigo_postal, nombre_sucursal, foto_perfil, rol,
        activo, ultimo_login, created_at, updated_at
    `

    const values = [
      data.email,
      passwordHash,
      data.nombre,
      data.apellido,
      data.telefono || null,
      data.direccion || null,
      data.codigo_postal || null,
      data.nombre_sucursal || null,
      data.foto_perfil || null,
      data.rol
    ]

    const result = await pool.query(query, values)
    return result.rows[0]
  }

  /**
   * Actualizar un usuario
   */
  static async actualizar(id: string, data: ActualizarUsuarioDTO): Promise<Usuario> {
    const campos: string[] = []
    const values: any[] = []
    let paramIndex = 1

    if (data.email !== undefined) {
      campos.push(`email = $${paramIndex}`)
      values.push(data.email)
      paramIndex++
    }

    if (data.nombre !== undefined) {
      campos.push(`nombre = $${paramIndex}`)
      values.push(data.nombre)
      paramIndex++
    }

    if (data.apellido !== undefined) {
      campos.push(`apellido = $${paramIndex}`)
      values.push(data.apellido)
      paramIndex++
    }

    if (data.telefono !== undefined) {
      campos.push(`telefono = $${paramIndex}`)
      values.push(data.telefono)
      paramIndex++
    }

    if (data.direccion !== undefined) {
      campos.push(`direccion = $${paramIndex}`)
      values.push(data.direccion)
      paramIndex++
    }

    if (data.codigo_postal !== undefined) {
      campos.push(`codigo_postal = $${paramIndex}`)
      values.push(data.codigo_postal)
      paramIndex++
    }

    if (data.nombre_sucursal !== undefined) {
      campos.push(`nombre_sucursal = $${paramIndex}`)
      values.push(data.nombre_sucursal)
      paramIndex++
    }

    if (data.foto_perfil !== undefined) {
      campos.push(`foto_perfil = $${paramIndex}`)
      values.push(data.foto_perfil)
      paramIndex++
    }

    if (data.rol !== undefined) {
      campos.push(`rol = $${paramIndex}`)
      values.push(data.rol)
      paramIndex++
    }

    if (data.activo !== undefined) {
      campos.push(`activo = $${paramIndex}`)
      values.push(data.activo)
      paramIndex++
    }

    if (campos.length === 0) {
      throw new Error('No hay campos para actualizar')
    }

    const query = `
      UPDATE usuarios
      SET ${campos.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING
        id, email, nombre, apellido, telefono, direccion,
        codigo_postal, nombre_sucursal, foto_perfil, rol,
        activo, ultimo_login, created_at, updated_at
    `

    values.push(id)

    const result = await pool.query(query, values)

    if (result.rows.length === 0) {
      throw new Error('Usuario no encontrado')
    }

    return result.rows[0]
  }

  /**
   * Cambiar contraseña de un usuario
   */
  static async cambiarPassword(id: string, passwordNueva: string): Promise<void> {
    const passwordHash = await bcrypt.hash(passwordNueva, SALT_ROUNDS)

    const query = `
      UPDATE usuarios
      SET password_hash = $1
      WHERE id = $2
    `

    await pool.query(query, [passwordHash, id])
  }

  /**
   * Verificar contraseña
   */
  static async verificarPassword(passwordPlain: string, passwordHash: string): Promise<boolean> {
    return bcrypt.compare(passwordPlain, passwordHash)
  }

  /**
   * Eliminar un usuario (soft delete - lo marca como inactivo)
   */
  static async eliminar(id: string): Promise<void> {
    const query = `
      UPDATE usuarios
      SET activo = false
      WHERE id = $1
    `

    await pool.query(query, [id])
  }

  /**
   * Actualizar último login
   */
  static async actualizarUltimoLogin(id: string): Promise<void> {
    const query = `
      UPDATE usuarios
      SET ultimo_login = NOW()
      WHERE id = $1
    `

    await pool.query(query, [id])
  }
}

// ============================================
// MODELO DE AUTENTICACIÓN
// ============================================

export class AuthModel {
  /**
   * Login - verificar credenciales y crear sesión
   */
  static async login(credentials: LoginDTO, ipAddress?: string, userAgent?: string): Promise<{ usuario: Usuario; token: string }> {
    // Obtener usuario por email
    const usuarioConPassword = await UsuarioModel.obtenerPorEmail(credentials.email)

    if (!usuarioConPassword) {
      throw new Error('Credenciales inválidas')
    }

    if (!usuarioConPassword.activo) {
      throw new Error('Usuario inactivo')
    }

    // Verificar contraseña
    const passwordValida = await UsuarioModel.verificarPassword(
      credentials.password,
      usuarioConPassword.password_hash
    )

    if (!passwordValida) {
      throw new Error('Credenciales inválidas')
    }

    // Generar token de sesión
    const token = crypto.randomBytes(32).toString('hex')

    // Calcular expiración (30 días si recordarme está activo, sino 1 día)
    const expiraEn = new Date()
    expiraEn.setDate(expiraEn.getDate() + (credentials.recordarme ? SESSION_EXPIRY_DAYS : 1))

    // Crear sesión
    const query = `
      INSERT INTO sesiones (usuario_id, token, expira_en, ip_address, user_agent)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `

    await pool.query(query, [usuarioConPassword.id, token, expiraEn, ipAddress, userAgent])

    // Actualizar último login
    await UsuarioModel.actualizarUltimoLogin(usuarioConPassword.id)

    // Eliminar password_hash antes de retornar
    const { password_hash, ...usuario } = usuarioConPassword

    return { usuario, token }
  }

  /**
   * Logout - eliminar sesión
   */
  static async logout(token: string): Promise<void> {
    const query = `
      DELETE FROM sesiones
      WHERE token = $1
    `

    await pool.query(query, [token])
  }

  /**
   * Verificar sesión - obtener usuario por token
   */
  static async verificarSesion(token: string): Promise<Usuario | null> {
    const query = `
      SELECT u.id, u.email, u.nombre, u.apellido, u.telefono, u.direccion,
             u.codigo_postal, u.nombre_sucursal, u.foto_perfil, u.rol,
             u.activo, u.ultimo_login, u.created_at, u.updated_at
      FROM sesiones s
      INNER JOIN usuarios u ON s.usuario_id = u.id
      WHERE s.token = $1
        AND s.expira_en > NOW()
        AND u.activo = true
    `

    const result = await pool.query(query, [token])

    if (result.rows.length === 0) {
      return null
    }

    // Actualizar timestamp de la sesión
    await pool.query(
      'UPDATE sesiones SET updated_at = NOW() WHERE token = $1',
      [token]
    )

    return result.rows[0]
  }

  /**
   * Limpiar sesiones expiradas
   */
  static async limpiarSesionesExpiradas(): Promise<void> {
    const query = `
      DELETE FROM sesiones
      WHERE expira_en < NOW()
    `

    await pool.query(query)
  }

  /**
   * Cerrar todas las sesiones de un usuario
   */
  static async cerrarTodasLasSesiones(usuarioId: string): Promise<void> {
    const query = `
      DELETE FROM sesiones
      WHERE usuario_id = $1
    `

    await pool.query(query, [usuarioId])
  }
}

// ============================================
// MODELO DE PERMISOS
// ============================================

export class PermisoModel {
  /**
   * Obtener todos los permisos
   */
  static async obtenerTodos(): Promise<PermisoRol[]> {
    const query = `
      SELECT * FROM permisos_roles
      ORDER BY rol, pagina
    `

    const result = await pool.query(query)
    return result.rows
  }

  /**
   * Obtener todos los permisos de un rol
   */
  static async obtenerPorRol(rol: Rol): Promise<PermisoRol[]> {
    const query = `
      SELECT * FROM permisos_roles
      WHERE rol = $1
      ORDER BY pagina
    `

    const result = await pool.query(query, [rol])
    return result.rows
  }

  /**
   * Verificar si un rol tiene permiso para una acción en una página
   */
  static async tienePermiso(
    rol: Rol,
    pagina: string,
    accion: 'ver' | 'crear' | 'editar' | 'eliminar' = 'ver'
  ): Promise<boolean> {
    const campoAccion = `puede_${accion}`

    const query = `
      SELECT ${campoAccion} as tiene_permiso
      FROM permisos_roles
      WHERE rol = $1 AND pagina = $2
    `

    const result = await pool.query(query, [rol, pagina])

    if (result.rows.length === 0) {
      return false
    }

    return result.rows[0].tiene_permiso
  }

  /**
   * Actualizar permisos de un rol para una página
   */
  static async actualizar(rol: Rol, pagina: string, permisos: ActualizarPermisoDTO): Promise<PermisoRol> {
    const campos: string[] = []
    const values: any[] = []
    let paramIndex = 1

    if (permisos.puede_ver !== undefined) {
      campos.push(`puede_ver = $${paramIndex}`)
      values.push(permisos.puede_ver)
      paramIndex++
    }

    if (permisos.puede_crear !== undefined) {
      campos.push(`puede_crear = $${paramIndex}`)
      values.push(permisos.puede_crear)
      paramIndex++
    }

    if (permisos.puede_editar !== undefined) {
      campos.push(`puede_editar = $${paramIndex}`)
      values.push(permisos.puede_editar)
      paramIndex++
    }

    if (permisos.puede_eliminar !== undefined) {
      campos.push(`puede_eliminar = $${paramIndex}`)
      values.push(permisos.puede_eliminar)
      paramIndex++
    }

    if (campos.length === 0) {
      throw new Error('No hay permisos para actualizar')
    }

    const query = `
      UPDATE permisos_roles
      SET ${campos.join(', ')}
      WHERE rol = $${paramIndex} AND pagina = $${paramIndex + 1}
      RETURNING *
    `

    values.push(rol, pagina)

    const result = await pool.query(query, values)

    if (result.rows.length === 0) {
      throw new Error('Permiso no encontrado')
    }

    return result.rows[0]
  }

  /**
   * Crear un permiso para un rol y página
   */
  static async crear(
    rol: Rol,
    pagina: string,
    permisos: ActualizarPermisoDTO
  ): Promise<PermisoRol> {
    const query = `
      INSERT INTO permisos_roles (rol, pagina, puede_ver, puede_crear, puede_editar, puede_eliminar)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `

    const values = [
      rol,
      pagina,
      permisos.puede_ver ?? true,
      permisos.puede_crear ?? false,
      permisos.puede_editar ?? false,
      permisos.puede_eliminar ?? false
    ]

    const result = await pool.query(query, values)
    return result.rows[0]
  }
}

// ============================================
// MODELO DE RECUPERACIÓN DE CONTRASEÑA
// ============================================

export class PasswordResetModel {
  /**
   * Crear token de recuperación (código de 6 dígitos)
   */
  static async crear(usuarioId: string): Promise<string> {
    // Generar código de 6 dígitos
    const token = Math.floor(100000 + Math.random() * 900000).toString()

    // Calcular expiración (24 horas)
    const expiraEn = new Date()
    expiraEn.setHours(expiraEn.getHours() + RESET_TOKEN_EXPIRY_HOURS)

    const query = `
      INSERT INTO password_reset_tokens (usuario_id, token, expira_en)
      VALUES ($1, $2, $3)
      RETURNING *
    `

    await pool.query(query, [usuarioId, token, expiraEn])

    return token
  }

  /**
   * Crear token por email (wrapper para compatibilidad)
   */
  static async crearToken(email: string): Promise<string> {
    const usuario = await UsuarioModel.obtenerPorEmail(email)

    if (!usuario) {
      throw new Error('Usuario no encontrado')
    }

    return this.crear(usuario.id)
  }

  /**
   * Verificar token de recuperación
   */
  static async verificar(usuarioId: string, token: string): Promise<boolean> {
    const query = `
      SELECT * FROM password_reset_tokens
      WHERE usuario_id = $1
        AND token = $2
        AND expira_en > NOW()
        AND usado = false
    `

    const result = await pool.query(query, [usuarioId, token])
    return result.rows.length > 0
  }

  /**
   * Verificar token de recuperación (solo por token)
   */
  static async verificarToken(token: string): Promise<PasswordResetToken | null> {
    const query = `
      SELECT * FROM password_reset_tokens
      WHERE token = $1
        AND expira_en > NOW()
        AND usado = false
    `

    const result = await pool.query(query, [token])
    return result.rows[0] || null
  }

  /**
   * Marcar token como usado
   */
  static async marcarComoUsado(usuarioId: string, token: string): Promise<void> {
    const query = `
      UPDATE password_reset_tokens
      SET usado = true
      WHERE usuario_id = $1 AND token = $2
    `

    await pool.query(query, [usuarioId, token])
  }

  /**
   * Invalidar todas las sesiones de un usuario
   */
  static async invalidarSesiones(usuarioId: string): Promise<void> {
    await AuthModel.cerrarTodasLasSesiones(usuarioId)
  }

  /**
   * Usar token de recuperación
   */
  static async usarToken(token: string, passwordNueva: string): Promise<void> {
    const tokenData = await this.verificarToken(token)

    if (!tokenData) {
      throw new Error('Token inválido o expirado')
    }

    // Cambiar contraseña
    await UsuarioModel.cambiarPassword(tokenData.usuario_id, passwordNueva)

    // Marcar token como usado
    await this.marcarComoUsado(tokenData.usuario_id, token)

    // Cerrar todas las sesiones del usuario por seguridad
    await this.invalidarSesiones(tokenData.usuario_id)
  }

  /**
   * Limpiar tokens expirados
   */
  static async limpiarTokensExpirados(): Promise<void> {
    const query = `
      DELETE FROM password_reset_tokens
      WHERE expira_en < NOW()
    `

    await pool.query(query)
  }
}
