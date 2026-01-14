"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import {
  User,
  Mail,
  Phone,
  MapPin,
  Building,
  Lock,
  Loader2,
  Eye,
  EyeOff,
  Save,
  Camera,
} from "lucide-react"
import { ActualizarUsuarioDTO, CambiarPasswordDTO } from "@/lib/types/auth"

interface PerfilFormData {
  nombre: string
  apellido: string
  telefono: string
  direccion: string
  codigo_postal: string
  nombre_sucursal: string
  foto_perfil: string
}

interface PasswordFormData {
  password_actual: string
  password_nueva: string
  password_confirmacion: string
}

const INITIAL_PASSWORD_FORM: PasswordFormData = {
  password_actual: "",
  password_nueva: "",
  password_confirmacion: "",
}

export function Perfil() {
  const { usuario, actualizarPerfil, cambiarPassword, recargarUsuario } = useAuth()

  // Profile form state
  const [perfilData, setPerfilData] = useState<PerfilFormData>({
    nombre: "",
    apellido: "",
    telefono: "",
    direccion: "",
    codigo_postal: "",
    nombre_sucursal: "",
    foto_perfil: "",
  })
  const [guardandoPerfil, setGuardandoPerfil] = useState(false)

  // Password form state
  const [passwordData, setPasswordData] = useState<PasswordFormData>(INITIAL_PASSWORD_FORM)
  const [guardandoPassword, setGuardandoPassword] = useState(false)
  const [mostrarPasswordActual, setMostrarPasswordActual] = useState(false)
  const [mostrarPasswordNueva, setMostrarPasswordNueva] = useState(false)
  const [mostrarPasswordConfirmacion, setMostrarPasswordConfirmacion] = useState(false)

  // Load user data
  useEffect(() => {
    if (usuario) {
      setPerfilData({
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        telefono: usuario.telefono || "",
        direccion: usuario.direccion || "",
        codigo_postal: usuario.codigo_postal || "",
        nombre_sucursal: usuario.nombre_sucursal || "",
        foto_perfil: usuario.foto_perfil || "",
      })
    }
  }, [usuario])

  const handleActualizarPerfil = async () => {
    if (!perfilData.nombre.trim() || !perfilData.apellido.trim()) {
      toast.error("Nombre y apellido son obligatorios")
      return
    }

    try {
      setGuardandoPerfil(true)

      const dataToSend: ActualizarUsuarioDTO = {
        nombre: perfilData.nombre.trim(),
        apellido: perfilData.apellido.trim(),
        telefono: perfilData.telefono.trim() || undefined,
        direccion: perfilData.direccion.trim() || undefined,
        codigo_postal: perfilData.codigo_postal.trim() || undefined,
        nombre_sucursal: perfilData.nombre_sucursal.trim() || undefined,
        foto_perfil: perfilData.foto_perfil.trim() || undefined,
      }

      await actualizarPerfil(dataToSend)
      await recargarUsuario()
    } catch (error) {
      // Error already handled in context
    } finally {
      setGuardandoPerfil(false)
    }
  }

  const handleCambiarPassword = async () => {
    // Validaciones
    if (
      !passwordData.password_actual.trim() ||
      !passwordData.password_nueva.trim() ||
      !passwordData.password_confirmacion.trim()
    ) {
      toast.error("Todos los campos de contraseña son obligatorios")
      return
    }

    if (passwordData.password_nueva.length < 6) {
      toast.error("La nueva contraseña debe tener al menos 6 caracteres")
      return
    }

    if (passwordData.password_nueva !== passwordData.password_confirmacion) {
      toast.error("Las contraseñas nuevas no coinciden")
      return
    }

    if (passwordData.password_actual === passwordData.password_nueva) {
      toast.error("La nueva contraseña debe ser diferente a la actual")
      return
    }

    try {
      setGuardandoPassword(true)

      const dataToSend: CambiarPasswordDTO = {
        password_actual: passwordData.password_actual,
        password_nueva: passwordData.password_nueva,
      }

      await cambiarPassword(dataToSend)
      setPasswordData(INITIAL_PASSWORD_FORM)
      setMostrarPasswordActual(false)
      setMostrarPasswordNueva(false)
      setMostrarPasswordConfirmacion(false)
    } catch (error) {
      // Error already handled in context
    } finally {
      setGuardandoPassword(false)
    }
  }

  const getInitials = (nombre: string, apellido: string) => {
    return `${nombre.charAt(0)}${apellido.charAt(0)}`.toUpperCase()
  }

  const getRoleLabel = (rol: string) => {
    const labels: Record<string, string> = {
      administrador: "Administrador",
      vendedor: "Vendedor",
      inventario: "Inventario",
    }
    return labels[rol] || rol
  }

  const getRoleBadgeVariant = (rol: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive"> = {
      administrador: "destructive",
      vendedor: "default",
      inventario: "secondary",
    }
    return variants[rol] || "default"
  }

  if (!usuario) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Mi Perfil</h1>
        <p className="text-muted-foreground mt-1">
          Administra tu información personal y configuración de cuenta
        </p>
      </div>

      {/* User Info Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20">
              <AvatarImage src={usuario.foto_perfil} />
              <AvatarFallback className="text-2xl">
                {getInitials(usuario.nombre, usuario.apellido)}
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-2xl">
                {usuario.nombre} {usuario.apellido}
              </CardTitle>
              <CardDescription className="flex items-center gap-2 mt-1">
                <Mail className="h-4 w-4" />
                {usuario.email}
              </CardDescription>
              <div className="mt-2">
                <Badge variant={getRoleBadgeVariant(usuario.rol)}>
                  {getRoleLabel(usuario.rol)}
                </Badge>
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Profile Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Información Personal
            </CardTitle>
            <CardDescription>
              Actualiza tus datos personales y de contacto
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
                <Label htmlFor="nombre">Nombre *</Label>
                <Input
                  id="nombre"
                  value={perfilData.nombre}
                  onChange={(e) =>
                    setPerfilData({ ...perfilData, nombre: e.target.value })
                  }
                  placeholder="Juan"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="apellido">Apellido *</Label>
                <Input
                  id="apellido"
                  value={perfilData.apellido}
                  onChange={(e) =>
                    setPerfilData({ ...perfilData, apellido: e.target.value })
                  }
                  placeholder="Pérez"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="telefono" className="flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  Teléfono
                </Label>
                <Input
                  id="telefono"
                  value={perfilData.telefono}
                  onChange={(e) =>
                    setPerfilData({ ...perfilData, telefono: e.target.value })
                  }
                  placeholder="+54 351 123 4567"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="direccion" className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Dirección
                </Label>
                <Input
                  id="direccion"
                  value={perfilData.direccion}
                  onChange={(e) =>
                    setPerfilData({ ...perfilData, direccion: e.target.value })
                  }
                  placeholder="Av. Colón 1234"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="codigo_postal">Código Postal</Label>
                <Input
                  id="codigo_postal"
                  value={perfilData.codigo_postal}
                  onChange={(e) =>
                    setPerfilData({ ...perfilData, codigo_postal: e.target.value })
                  }
                  placeholder="5000"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="nombre_sucursal" className="flex items-center gap-2">
                  <Building className="h-4 w-4" />
                  Sucursal
                </Label>
                <Input
                  id="nombre_sucursal"
                  value={perfilData.nombre_sucursal}
                  onChange={(e) =>
                    setPerfilData({
                      ...perfilData,
                      nombre_sucursal: e.target.value,
                    })
                  }
                  placeholder="Sucursal Centro"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="foto_perfil" className="flex items-center gap-2">
                  <Camera className="h-4 w-4" />
                  URL de Foto de Perfil
                </Label>
                <Input
                  id="foto_perfil"
                  value={perfilData.foto_perfil}
                  onChange={(e) =>
                    setPerfilData({ ...perfilData, foto_perfil: e.target.value })
                  }
                  placeholder="https://ejemplo.com/foto.jpg"
                />
                <p className="text-xs text-muted-foreground">
                  Ingresa la URL de tu foto de perfil
                </p>
              </div>
            </div>

            <Separator />

            <Button
              onClick={handleActualizarPerfil}
              disabled={guardandoPerfil}
              className="w-full"
            >
              {guardandoPerfil ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Guardar Cambios
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Change Password */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Cambiar Contraseña
            </CardTitle>
            <CardDescription>
              Actualiza tu contraseña para mantener tu cuenta segura
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password_actual">Contraseña Actual *</Label>
              <div className="relative">
                <Input
                  id="password_actual"
                  type={mostrarPasswordActual ? "text" : "password"}
                  value={passwordData.password_actual}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      password_actual: e.target.value,
                    })
                  }
                  placeholder="Contraseña actual"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setMostrarPasswordActual(!mostrarPasswordActual)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                >
                  {mostrarPasswordActual ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Separator />

            <div className="space-y-2">
              <Label htmlFor="password_nueva">Nueva Contraseña *</Label>
              <div className="relative">
                <Input
                  id="password_nueva"
                  type={mostrarPasswordNueva ? "text" : "password"}
                  value={passwordData.password_nueva}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      password_nueva: e.target.value,
                    })
                  }
                  placeholder="Nueva contraseña (mín. 6 caracteres)"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setMostrarPasswordNueva(!mostrarPasswordNueva)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                >
                  {mostrarPasswordNueva ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password_confirmacion">Confirmar Nueva Contraseña *</Label>
              <div className="relative">
                <Input
                  id="password_confirmacion"
                  type={mostrarPasswordConfirmacion ? "text" : "password"}
                  value={passwordData.password_confirmacion}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      password_confirmacion: e.target.value,
                    })
                  }
                  placeholder="Confirma la nueva contraseña"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() =>
                    setMostrarPasswordConfirmacion(!mostrarPasswordConfirmacion)
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                >
                  {mostrarPasswordConfirmacion ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="bg-muted p-3 rounded-md">
              <p className="text-sm text-muted-foreground">
                <strong>Requisitos de contraseña:</strong>
              </p>
              <ul className="text-sm text-muted-foreground mt-1 list-disc list-inside">
                <li>Mínimo 6 caracteres</li>
                <li>Debe ser diferente a la contraseña actual</li>
              </ul>
            </div>

            <Button
              onClick={handleCambiarPassword}
              disabled={guardandoPassword}
              className="w-full"
            >
              {guardandoPassword ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Cambiando contraseña...
                </>
              ) : (
                <>
                  <Lock className="mr-2 h-4 w-4" />
                  Cambiar Contraseña
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Account Info */}
      <Card>
        <CardHeader>
          <CardTitle>Información de la Cuenta</CardTitle>
          <CardDescription>Detalles de tu cuenta en el sistema</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Email</p>
              <p className="font-medium">{usuario.email}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Rol</p>
              <p className="font-medium">{getRoleLabel(usuario.rol)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Estado</p>
              <p className="font-medium">
                <Badge variant={usuario.activo ? "default" : "secondary"}>
                  {usuario.activo ? "Activo" : "Inactivo"}
                </Badge>
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Último acceso</p>
              <p className="font-medium">
                {usuario.ultimo_login
                  ? new Date(usuario.ultimo_login).toLocaleString("es-AR")
                  : "Nunca"}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Cuenta creada</p>
              <p className="font-medium">
                {new Date(usuario.created_at).toLocaleDateString("es-AR")}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
