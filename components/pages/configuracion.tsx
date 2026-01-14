"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import { Settings, Loader2, Save, Shield, Eye, Plus, Edit, Trash2 } from "lucide-react"

interface PermisoRol {
  id: string
  rol: string
  pagina: string
  puede_ver: boolean
  puede_crear: boolean
  puede_editar: boolean
  puede_eliminar: boolean
}

interface PermisoPorPagina {
  pagina: string
  puede_ver: boolean
  puede_crear: boolean
  puede_editar: boolean
  puede_eliminar: boolean
}

const PAGINAS_DISPONIBLES = [
  { id: "dashboard", nombre: "Dashboard", descripcion: "Página principal con estadísticas" },
  { id: "ventas", nombre: "Ventas", descripcion: "Módulo de ventas" },
  { id: "reservas", nombre: "Reservas", descripcion: "Gestión de reservas" },
  { id: "inventario", nombre: "Inventario", descripcion: "Gestión de inventario" },
  {
    id: "movimientos-stock",
    nombre: "Movimientos de Stock",
    descripcion: "Historial de movimientos",
  },
  { id: "solicitudes", nombre: "Transferencias", descripcion: "Transferencias entre almacenes" },
  { id: "pedidos", nombre: "Pedidos", descripcion: "Gestión de pedidos" },
  { id: "reportes", nombre: "Reportes", descripcion: "Reportes y estadísticas" },
  { id: "usuarios", nombre: "Usuarios", descripcion: "Gestión de usuarios" },
  { id: "configuracion", nombre: "Configuración", descripcion: "Configuración del sistema" },
]

const ROLES = [
  { id: "administrador", nombre: "Administrador", color: "destructive" },
  { id: "vendedor", nombre: "Vendedor", color: "default" },
  { id: "inventario", nombre: "Inventario", color: "secondary" },
] as const

export function Configuracion() {
  const { usuario: usuarioActual } = useAuth()
  const [permisos, setPermisos] = useState<PermisoRol[]>([])
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [rolActivo, setRolActivo] = useState<string>("vendedor")

  // Verificar que el usuario actual es administrador
  useEffect(() => {
    if (usuarioActual?.rol !== "administrador") {
      toast.error("No tienes permisos para acceder a esta página")
      return
    }
    cargarPermisos()
  }, [usuarioActual])

  const cargarPermisos = async () => {
    try {
      setCargando(true)
      const response = await fetch("/api/permisos")
      const data = await response.json()

      if (data.success) {
        setPermisos(data.data)
      } else {
        toast.error(data.error || "Error al cargar permisos")
      }
    } catch (error) {
      console.error("Error al cargar permisos:", error)
      toast.error("Error al cargar permisos")
    } finally {
      setCargando(false)
    }
  }

  const handleGuardarPermisos = async () => {
    try {
      setGuardando(true)

      const response = await fetch("/api/permisos", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permisos }),
      })

      const data = await response.json()

      if (data.success) {
        toast.success("Permisos guardados exitosamente")
        cargarPermisos()
      } else {
        toast.error(data.error || "Error al guardar permisos")
      }
    } catch (error) {
      console.error("Error al guardar permisos:", error)
      toast.error("Error al guardar permisos")
    } finally {
      setGuardando(false)
    }
  }

  const togglePermiso = (
    rol: string,
    pagina: string,
    tipo: "puede_ver" | "puede_crear" | "puede_editar" | "puede_eliminar"
  ) => {
    setPermisos((prevPermisos) => {
      const permisoExistente = prevPermisos.find(
        (p) => p.rol === rol && p.pagina === pagina
      )

      if (permisoExistente) {
        // Actualizar permiso existente
        return prevPermisos.map((p) =>
          p.rol === rol && p.pagina === pagina ? { ...p, [tipo]: !p[tipo] } : p
        )
      } else {
        // Crear nuevo permiso
        const nuevoPermiso: PermisoRol = {
          id: `temp-${Date.now()}`,
          rol,
          pagina,
          puede_ver: tipo === "puede_ver",
          puede_crear: tipo === "puede_crear",
          puede_editar: tipo === "puede_editar",
          puede_eliminar: tipo === "puede_eliminar",
        }
        return [...prevPermisos, nuevoPermiso]
      }
    })
  }

  const getPermisosPorRol = (rol: string): PermisoPorPagina[] => {
    return PAGINAS_DISPONIBLES.map((pagina) => {
      const permiso = permisos.find((p) => p.rol === rol && p.pagina === pagina.id)
      return {
        pagina: pagina.id,
        puede_ver: permiso?.puede_ver || false,
        puede_crear: permiso?.puede_crear || false,
        puede_editar: permiso?.puede_editar || false,
        puede_eliminar: permiso?.puede_eliminar || false,
      }
    })
  }

  const getPaginaNombre = (paginaId: string) => {
    return PAGINAS_DISPONIBLES.find((p) => p.id === paginaId)?.nombre || paginaId
  }

  const getPaginaDescripcion = (paginaId: string) => {
    return PAGINAS_DISPONIBLES.find((p) => p.id === paginaId)?.descripcion || ""
  }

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
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Settings className="h-8 w-8" />
            Configuración del Sistema
          </h1>
          <p className="text-muted-foreground mt-1">
            Administra los permisos y configuraciones del sistema
          </p>
        </div>
        <Button onClick={handleGuardarPermisos} disabled={guardando}>
          {guardando ? (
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
      </div>

      {/* Permissions Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Permisos por Rol
          </CardTitle>
          <CardDescription>
            Configura qué páginas y acciones puede realizar cada rol
          </CardDescription>
        </CardHeader>
        <CardContent>
          {cargando ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <Tabs value={rolActivo} onValueChange={setRolActivo}>
              <TabsList className="grid w-full grid-cols-3">
                {ROLES.map((rol) => (
                  <TabsTrigger key={rol.id} value={rol.id}>
                    <Badge variant={rol.color as any} className="mr-2">
                      {rol.nombre}
                    </Badge>
                  </TabsTrigger>
                ))}
              </TabsList>

              {ROLES.map((rol) => {
                const permisosRol = getPermisosPorRol(rol.id)

                return (
                  <TabsContent key={rol.id} value={rol.id} className="space-y-4">
                    <div className="rounded-md border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[250px]">Página</TableHead>
                            <TableHead className="text-center w-[120px]">
                              <div className="flex items-center justify-center gap-2">
                                <Eye className="h-4 w-4" />
                                Ver
                              </div>
                            </TableHead>
                            <TableHead className="text-center w-[120px]">
                              <div className="flex items-center justify-center gap-2">
                                <Plus className="h-4 w-4" />
                                Crear
                              </div>
                            </TableHead>
                            <TableHead className="text-center w-[120px]">
                              <div className="flex items-center justify-center gap-2">
                                <Edit className="h-4 w-4" />
                                Editar
                              </div>
                            </TableHead>
                            <TableHead className="text-center w-[120px]">
                              <div className="flex items-center justify-center gap-2">
                                <Trash2 className="h-4 w-4" />
                                Eliminar
                              </div>
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {PAGINAS_DISPONIBLES.map((pagina) => {
                            const permiso = permisosRol.find(
                              (p) => p.pagina === pagina.id
                            )

                            return (
                              <TableRow key={pagina.id}>
                                <TableCell>
                                  <div>
                                    <p className="font-medium">{pagina.nombre}</p>
                                    <p className="text-sm text-muted-foreground">
                                      {pagina.descripcion}
                                    </p>
                                  </div>
                                </TableCell>
                                <TableCell className="text-center">
                                  <div className="flex justify-center">
                                    <Checkbox
                                      checked={permiso?.puede_ver || false}
                                      onCheckedChange={() =>
                                        togglePermiso(rol.id, pagina.id, "puede_ver")
                                      }
                                      className="shadow-lg !border-2 !border-solid !border-gray-400 dark:!border-gray-600 bg-background"
                                    />
                                  </div>
                                </TableCell>
                                <TableCell className="text-center">
                                  <div className="flex justify-center">
                                    <Checkbox
                                      checked={permiso?.puede_crear || false}
                                      onCheckedChange={() =>
                                        togglePermiso(rol.id, pagina.id, "puede_crear")
                                      }
                                      disabled={!permiso?.puede_ver}
                                      className="shadow-lg !border-2 !border-solid !border-gray-400 dark:!border-gray-600 bg-background"
                                    />
                                  </div>
                                </TableCell>
                                <TableCell className="text-center">
                                  <div className="flex justify-center">
                                    <Checkbox
                                      checked={permiso?.puede_editar || false}
                                      onCheckedChange={() =>
                                        togglePermiso(rol.id, pagina.id, "puede_editar")
                                      }
                                      disabled={!permiso?.puede_ver}
                                      className="shadow-lg !border-2 !border-solid !border-gray-400 dark:!border-gray-600 bg-background"
                                    />
                                  </div>
                                </TableCell>
                                <TableCell className="text-center">
                                  <div className="flex justify-center">
                                    <Checkbox
                                      checked={permiso?.puede_eliminar || false}
                                      onCheckedChange={() =>
                                        togglePermiso(
                                          rol.id,
                                          pagina.id,
                                          "puede_eliminar"
                                        )
                                      }
                                      disabled={!permiso?.puede_ver}
                                      className="shadow-lg !border-2 !border-solid !border-gray-400 dark:!border-gray-600 bg-background"
                                    />
                                  </div>
                                </TableCell>
                              </TableRow>
                            )
                          })}
                        </TableBody>
                      </Table>
                    </div>

                    <div className="bg-muted p-4 rounded-md">
                      <h4 className="font-medium mb-2">Resumen de permisos</h4>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Puede Ver</p>
                          <p className="font-bold text-lg">
                            {permisosRol.filter((p) => p.puede_ver).length}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Puede Crear</p>
                          <p className="font-bold text-lg">
                            {permisosRol.filter((p) => p.puede_crear).length}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Puede Editar</p>
                          <p className="font-bold text-lg">
                            {permisosRol.filter((p) => p.puede_editar).length}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Puede Eliminar</p>
                          <p className="font-bold text-lg">
                            {permisosRol.filter((p) => p.puede_eliminar).length}
                          </p>
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                )
              })}
            </Tabs>
          )}
        </CardContent>
      </Card>

      {/* Information Card */}
      <Card>
        <CardHeader>
          <CardTitle>Información sobre Permisos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex gap-2">
            <Eye className="h-5 w-5 text-muted-foreground flex-shrink-0" />
            <div>
              <p className="font-medium">Ver</p>
              <p className="text-muted-foreground">
                El usuario puede acceder y visualizar la página
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Plus className="h-5 w-5 text-muted-foreground flex-shrink-0" />
            <div>
              <p className="font-medium">Crear</p>
              <p className="text-muted-foreground">
                El usuario puede crear nuevos registros en esta página
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Edit className="h-5 w-5 text-muted-foreground flex-shrink-0" />
            <div>
              <p className="font-medium">Editar</p>
              <p className="text-muted-foreground">
                El usuario puede modificar registros existentes
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Trash2 className="h-5 w-5 text-muted-foreground flex-shrink-0" />
            <div>
              <p className="font-medium">Eliminar</p>
              <p className="text-muted-foreground">
                El usuario puede eliminar registros existentes
              </p>
            </div>
          </div>
          <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-md">
            <p className="text-amber-900 dark:text-amber-100">
              <strong>Nota:</strong> Los cambios en los permisos se aplicarán inmediatamente
              después de guardar. Los usuarios deberán cerrar sesión y volver a iniciarla
              para que los cambios surtan efecto.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
