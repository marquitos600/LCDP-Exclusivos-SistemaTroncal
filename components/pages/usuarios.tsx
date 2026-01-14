"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import {
  UserPlus,
  Search,
  Edit,
  Trash2,
  Loader2,
  Eye,
  EyeOff,
  Mail,
  Phone,
  MapPin,
  Building,
} from "lucide-react"
import { Usuario, Rol } from "@/lib/types/auth"

interface UsuarioFormData {
  email: string
  password: string
  nombre: string
  apellido: string
  telefono: string
  direccion: string
  codigo_postal: string
  nombre_sucursal: string
  rol: Rol
}

const INITIAL_FORM_DATA: UsuarioFormData = {
  email: "",
  password: "",
  nombre: "",
  apellido: "",
  telefono: "",
  direccion: "",
  codigo_postal: "",
  nombre_sucursal: "",
  rol: "vendedor",
}

export function Usuarios() {
  const { usuario: usuarioActual } = useAuth()
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [cargando, setCargando] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [filtroRol, setFiltroRol] = useState<string>("todos")
  const [filtroEstado, setFiltroEstado] = useState<string>("todos")

  // Dialog states
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editandoUsuario, setEditandoUsuario] = useState<Usuario | null>(null)
  const [formData, setFormData] = useState<UsuarioFormData>(INITIAL_FORM_DATA)
  const [guardando, setGuardando] = useState(false)
  const [mostrarPassword, setMostrarPassword] = useState(false)

  // Delete dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [usuarioAEliminar, setUsuarioAEliminar] = useState<Usuario | null>(null)
  const [eliminando, setEliminando] = useState(false)

  // Verificar que el usuario actual es administrador
  useEffect(() => {
    if (usuarioActual?.rol !== "administrador") {
      toast.error("No tienes permisos para acceder a esta página")
      return
    }
    cargarUsuarios()
  }, [usuarioActual])

  const cargarUsuarios = async () => {
    try {
      setCargando(true)
      const response = await fetch("/api/usuarios")
      const data = await response.json()

      if (data.success) {
        setUsuarios(data.data)
      } else {
        toast.error(data.error || "Error al cargar usuarios")
      }
    } catch (error) {
      console.error("Error al cargar usuarios:", error)
      toast.error("Error al cargar usuarios")
    } finally {
      setCargando(false)
    }
  }

  const handleNuevoUsuario = () => {
    setEditandoUsuario(null)
    setFormData(INITIAL_FORM_DATA)
    setMostrarPassword(false)
    setDialogOpen(true)
  }

  const handleEditarUsuario = (usuario: Usuario) => {
    setEditandoUsuario(usuario)
    setFormData({
      email: usuario.email,
      password: "",
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      telefono: usuario.telefono || "",
      direccion: usuario.direccion || "",
      codigo_postal: usuario.codigo_postal || "",
      nombre_sucursal: usuario.nombre_sucursal || "",
      rol: usuario.rol,
    })
    setMostrarPassword(false)
    setDialogOpen(true)
  }

  const handleGuardarUsuario = async () => {
    // Validaciones
    if (!formData.email.trim() || !formData.nombre.trim() || !formData.apellido.trim()) {
      toast.error("Email, nombre y apellido son obligatorios")
      return
    }

    if (!editandoUsuario && !formData.password.trim()) {
      toast.error("La contraseña es obligatoria para nuevos usuarios")
      return
    }

    if (formData.password && formData.password.length < 6) {
      toast.error("La contraseña debe tener al menos 6 caracteres")
      return
    }

    try {
      setGuardando(true)

      if (editandoUsuario) {
        // Actualizar usuario existente
        const dataToSend: any = {
          email: formData.email.trim(),
          nombre: formData.nombre.trim(),
          apellido: formData.apellido.trim(),
          telefono: formData.telefono.trim() || null,
          direccion: formData.direccion.trim() || null,
          codigo_postal: formData.codigo_postal.trim() || null,
          nombre_sucursal: formData.nombre_sucursal.trim() || null,
          rol: formData.rol,
        }

        const response = await fetch(`/api/usuarios/${editandoUsuario.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(dataToSend),
        })

        const data = await response.json()

        if (data.success) {
          toast.success("Usuario actualizado exitosamente")

          // Si se cambió la contraseña, hacer una petición adicional
          if (formData.password.trim()) {
            const passwordResponse = await fetch(
              `/api/usuarios/${editandoUsuario.id}/cambiar-password`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  password_nueva: formData.password,
                }),
              }
            )

            const passwordData = await passwordResponse.json()
            if (passwordData.success) {
              toast.success("Contraseña actualizada")
            } else {
              toast.error(passwordData.error || "Error al actualizar contraseña")
            }
          }

          setDialogOpen(false)
          cargarUsuarios()
        } else {
          toast.error(data.error || "Error al actualizar usuario")
        }
      } else {
        // Crear nuevo usuario
        const response = await fetch("/api/usuarios", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: formData.email.trim(),
            password: formData.password,
            nombre: formData.nombre.trim(),
            apellido: formData.apellido.trim(),
            telefono: formData.telefono.trim() || null,
            direccion: formData.direccion.trim() || null,
            codigo_postal: formData.codigo_postal.trim() || null,
            nombre_sucursal: formData.nombre_sucursal.trim() || null,
            rol: formData.rol,
          }),
        })

        const data = await response.json()

        if (data.success) {
          toast.success("Usuario creado exitosamente")
          setDialogOpen(false)
          cargarUsuarios()
        } else {
          toast.error(data.error || "Error al crear usuario")
        }
      }
    } catch (error) {
      console.error("Error al guardar usuario:", error)
      toast.error("Error al guardar usuario")
    } finally {
      setGuardando(false)
    }
  }

  const handleEliminarUsuario = (usuario: Usuario) => {
    setUsuarioAEliminar(usuario)
    setDeleteDialogOpen(true)
  }

  const confirmarEliminacion = async () => {
    if (!usuarioAEliminar) return

    try {
      setEliminando(true)

      const response = await fetch(`/api/usuarios/${usuarioAEliminar.id}`, {
        method: "DELETE",
      })

      const data = await response.json()

      if (data.success) {
        toast.success("Usuario eliminado exitosamente")
        setDeleteDialogOpen(false)
        cargarUsuarios()
      } else {
        toast.error(data.error || "Error al eliminar usuario")
      }
    } catch (error) {
      console.error("Error al eliminar usuario:", error)
      toast.error("Error al eliminar usuario")
    } finally {
      setEliminando(false)
    }
  }

  const getInitials = (nombre: string, apellido: string) => {
    return `${nombre.charAt(0)}${apellido.charAt(0)}`.toUpperCase()
  }

  const getRoleBadgeVariant = (rol: Rol) => {
    const variants: Record<Rol, "default" | "secondary" | "destructive"> = {
      administrador: "destructive",
      vendedor: "default",
      inventario: "secondary",
    }
    return variants[rol]
  }

  const getRoleLabel = (rol: Rol) => {
    const labels: Record<Rol, string> = {
      administrador: "Administrador",
      vendedor: "Vendedor",
      inventario: "Inventario",
    }
    return labels[rol]
  }

  // Filtrar usuarios
  const usuariosFiltrados = usuarios.filter((usuario) => {
    const matchSearch =
      searchQuery === "" ||
      usuario.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
      usuario.apellido.toLowerCase().includes(searchQuery.toLowerCase()) ||
      usuario.email.toLowerCase().includes(searchQuery.toLowerCase())

    const matchRol = filtroRol === "todos" || usuario.rol === filtroRol
    const matchEstado =
      filtroEstado === "todos" ||
      (filtroEstado === "activos" && usuario.activo) ||
      (filtroEstado === "inactivos" && !usuario.activo)

    return matchSearch && matchRol && matchEstado
  })

  // Verificar permisos
  if (usuarioActual?.rol !== "administrador") {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Acceso Denegado</h2>
          <p className="text-muted-foreground">
            No tienes permisos para acceder a esta página
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold">Gestión de Usuarios</h1>
          <p className="text-muted-foreground mt-1">
            Administra los usuarios del sistema
          </p>
        </div>
        <Button onClick={handleNuevoUsuario}>
          <UserPlus className="mr-2 h-4 w-4" />
          Nuevo Usuario
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nombre, apellido o email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={filtroRol} onValueChange={setFiltroRol}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filtrar por rol" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos los roles</SelectItem>
                <SelectItem value="administrador">Administrador</SelectItem>
                <SelectItem value="vendedor">Vendedor</SelectItem>
                <SelectItem value="inventario">Inventario</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filtroEstado} onValueChange={setFiltroEstado}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filtrar por estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="activos">Activos</SelectItem>
                <SelectItem value="inactivos">Inactivos</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>Usuarios</CardTitle>
          <CardDescription>
            {usuariosFiltrados.length} usuario(s) encontrado(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {cargando ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : usuariosFiltrados.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No se encontraron usuarios
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Usuario</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Rol</TableHead>
                    <TableHead>Sucursal</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {usuariosFiltrados.map((usuario) => (
                    <TableRow key={usuario.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarImage src={usuario.foto_perfil} />
                            <AvatarFallback>
                              {getInitials(usuario.nombre, usuario.apellido)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">
                              {usuario.nombre} {usuario.apellido}
                            </p>
                            {usuario.telefono && (
                              <p className="text-sm text-muted-foreground flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {usuario.telefono}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-sm">
                          <Mail className="h-3 w-3 text-muted-foreground" />
                          {usuario.email}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getRoleBadgeVariant(usuario.rol)}>
                          {getRoleLabel(usuario.rol)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {usuario.nombre_sucursal ? (
                          <div className="flex items-center gap-1 text-sm">
                            <Building className="h-3 w-3 text-muted-foreground" />
                            {usuario.nombre_sucursal}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={usuario.activo ? "default" : "secondary"}>
                          {usuario.activo ? "Activo" : "Inactivo"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEditarUsuario(usuario)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEliminarUsuario(usuario)}
                            disabled={usuario.id === usuarioActual?.id}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editandoUsuario ? "Editar Usuario" : "Nuevo Usuario"}
            </DialogTitle>
            <DialogDescription>
              {editandoUsuario
                ? "Modifica los datos del usuario"
                : "Completa el formulario para crear un nuevo usuario"}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {/* Datos de acceso */}
            <div className="space-y-4">
              <h3 className="font-semibold text-sm text-muted-foreground">
                Datos de Acceso
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="usuario@ejemplo.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">
                    Contraseña {editandoUsuario ? "(dejar vacío para no cambiar)" : "*"}
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={mostrarPassword ? "text" : "password"}
                      value={formData.password}
                      onChange={(e) =>
                        setFormData({ ...formData, password: e.target.value })
                      }
                      placeholder={editandoUsuario ? "Nueva contraseña" : "Contraseña"}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setMostrarPassword(!mostrarPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      tabIndex={-1}
                    >
                      {mostrarPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Datos personales */}
            <div className="space-y-4">
              <h3 className="font-semibold text-sm text-muted-foreground">
                Datos Personales
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="nombre">Nombre *</Label>
                  <Input
                    id="nombre"
                    value={formData.nombre}
                    onChange={(e) =>
                      setFormData({ ...formData, nombre: e.target.value })
                    }
                    placeholder="Juan"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="apellido">Apellido *</Label>
                  <Input
                    id="apellido"
                    value={formData.apellido}
                    onChange={(e) =>
                      setFormData({ ...formData, apellido: e.target.value })
                    }
                    placeholder="Pérez"
                  />
                </div>
              </div>
            </div>

            {/* Datos de contacto */}
            <div className="space-y-4">
              <h3 className="font-semibold text-sm text-muted-foreground">
                Datos de Contacto
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="telefono">Teléfono</Label>
                  <Input
                    id="telefono"
                    value={formData.telefono}
                    onChange={(e) =>
                      setFormData({ ...formData, telefono: e.target.value })
                    }
                    placeholder="+54 351 123 4567"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="codigo_postal">Código Postal</Label>
                  <Input
                    id="codigo_postal"
                    value={formData.codigo_postal}
                    onChange={(e) =>
                      setFormData({ ...formData, codigo_postal: e.target.value })
                    }
                    placeholder="5000"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="direccion">Dirección</Label>
                  <Input
                    id="direccion"
                    value={formData.direccion}
                    onChange={(e) =>
                      setFormData({ ...formData, direccion: e.target.value })
                    }
                    placeholder="Av. Colón 1234"
                  />
                </div>
              </div>
            </div>

            {/* Datos laborales */}
            <div className="space-y-4">
              <h3 className="font-semibold text-sm text-muted-foreground">
                Datos Laborales
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="rol">Rol *</Label>
                  <Select
                    value={formData.rol}
                    onValueChange={(value: Rol) =>
                      setFormData({ ...formData, rol: value })
                    }
                  >
                    <SelectTrigger id="rol">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="administrador">Administrador</SelectItem>
                      <SelectItem value="vendedor">Vendedor</SelectItem>
                      <SelectItem value="inventario">Inventario</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nombre_sucursal">Nombre Sucursal</Label>
                  <Input
                    id="nombre_sucursal"
                    value={formData.nombre_sucursal}
                    onChange={(e) =>
                      setFormData({ ...formData, nombre_sucursal: e.target.value })
                    }
                    placeholder="Sucursal Centro"
                  />
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleGuardarUsuario} disabled={guardando}>
              {guardando ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                "Guardar"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción desactivará al usuario{" "}
              <strong>
                {usuarioAEliminar?.nombre} {usuarioAEliminar?.apellido}
              </strong>
              . El usuario no podrá acceder al sistema.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={eliminando}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmarEliminacion}
              disabled={eliminando}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {eliminando ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Eliminando...
                </>
              ) : (
                "Eliminar"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
