const { Pool } = require('pg')
const fs = require('fs')
const path = require('path')
const bcrypt = require('bcryptjs')

// Leer DATABASE_URL del .env
const envPath = path.join(__dirname, '..', '.env')
const envContent = fs.readFileSync(envPath, 'utf8')
const dbUrlMatch = envContent.match(/DATABASE_URL\s*=\s*(.+)/)
const DATABASE_URL = dbUrlMatch ? dbUrlMatch[1].trim() : null

if (!DATABASE_URL) {
  throw new Error('DATABASE_URL no encontrada en .env')
}

const pool = new Pool({
  connectionString: DATABASE_URL,
})

async function crearSistemaUsuarios() {
  const client = await pool.connect()

  try {
    console.log('=== Creando sistema de usuarios y autenticación ===\n')

    // Leer el archivo SQL de migración
    const migrationPath = path.join(__dirname, 'migrations', 'crear-sistema-usuarios.sql')
    let migrationSQL = fs.readFileSync(migrationPath, 'utf8')

    // Generar hash real para la contraseña admin123
    const passwordHash = await bcrypt.hash('admin123', 10)
    console.log('🔐 Generando contraseña segura para usuario administrador...')

    // Reemplazar el placeholder del hash con el hash real
    migrationSQL = migrationSQL.replace(
      /\$2b\$10\$rQZ9YZ9YZ9YZ9YZ9YZ9YZ\.YZ9YZ9YZ9YZ9YZ9YZ9YZ9YZ9YZ9YZ9Y/g,
      passwordHash
    )

    // Ejecutar la migración
    await client.query(migrationSQL)

    console.log('✓ Tabla "usuarios" creada exitosamente')
    console.log('✓ Tabla "permisos_roles" creada exitosamente')
    console.log('✓ Tabla "password_reset_tokens" creada exitosamente')
    console.log('✓ Tabla "sesiones" creada exitosamente')
    console.log('✓ Índices creados')
    console.log('✓ Triggers configurados')
    console.log('✓ Permisos por defecto insertados')
    console.log('✓ Usuario administrador creado')

    // Verificar que las tablas existen
    const checkTables = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_name IN ('usuarios', 'permisos_roles', 'password_reset_tokens', 'sesiones')
      ORDER BY table_name
    `)

    if (checkTables.rows.length === 4) {
      console.log('\n✅ Migración completada con éxito')

      // Mostrar estructura de la tabla usuarios
      const columnsUsuarios = await client.query(`
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_name = 'usuarios'
        ORDER BY ordinal_position
      `)

      console.log('\n📋 Estructura de la tabla "usuarios":')
      console.log('─'.repeat(80))
      columnsUsuarios.rows.forEach(col => {
        console.log(`${col.column_name.padEnd(30)} | ${col.data_type.padEnd(20)} | ${col.is_nullable === 'NO' ? 'NOT NULL' : 'NULL'}`)
      })
      console.log('─'.repeat(80))

      // Mostrar usuario administrador
      const adminUser = await client.query(`
        SELECT email, nombre, apellido, rol, nombre_sucursal
        FROM usuarios
        WHERE rol = 'administrador'
      `)

      if (adminUser.rows.length > 0) {
        const admin = adminUser.rows[0]
        console.log('\n👤 Usuario Administrador creado:')
        console.log('─'.repeat(80))
        console.log(`Email:           ${admin.email}`)
        console.log(`Nombre:          ${admin.nombre} ${admin.apellido}`)
        console.log(`Rol:             ${admin.rol}`)
        console.log(`Sucursal:        ${admin.nombre_sucursal}`)
        console.log(`Contraseña:      admin123`)
        console.log('─'.repeat(80))
        console.log('\n⚠️  IMPORTANTE: Cambia la contraseña después del primer login')
      }

      // Mostrar permisos configurados
      const permisos = await client.query(`
        SELECT rol, COUNT(*) as total_permisos
        FROM permisos_roles
        GROUP BY rol
        ORDER BY rol
      `)

      console.log('\n🔑 Permisos configurados por rol:')
      console.log('─'.repeat(80))
      permisos.rows.forEach(p => {
        console.log(`${p.rol.padEnd(20)} | ${p.total_permisos} permisos`)
      })
      console.log('─'.repeat(80))

    } else {
      console.log('\n❌ Error: Las tablas no se crearon correctamente')
    }

  } catch (error) {
    console.error('\n❌ Error al crear sistema de usuarios:', error.message)
    throw error
  } finally {
    client.release()
    await pool.end()
  }
}

crearSistemaUsuarios()
