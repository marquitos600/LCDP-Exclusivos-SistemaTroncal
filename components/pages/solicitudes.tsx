"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, Clock, Truck, CheckCircle, AlertCircle, Calendar, Package } from "lucide-react"
import { ClipboardList } from "lucide-react" // Import ClipboardList

interface Solicitud {
  id: string
  numeroSolicitud: string
  producto: {
    marca: string
    modelo: string
    año: string
    codigo: string
  }
  cantidad: number
  prioridad: "baja" | "media" | "alta" | "urgente"
  estado: "pendiente" | "aprobada" | "en-preparacion" | "enviada" | "recibida" | "cancelada"
  fechaSolicitud: string
  fechaEstimada?: string
  fechaRecibida?: string
  observaciones: string
  solicitadoPor: string
}

// Mock data
const mockSolicitudes: Solicitud[] = [
  {
    id: "1",
    numeroSolicitud: "SOL-2024-001",
    producto: {
      marca: "Toyota",
      modelo: "Corolla",
      año: "2020-2023",
      codigo: "PAR-TOY-COR-2020-001",
    },
    cantidad: 2,
    prioridad: "alta",
    estado: "enviada",
    fechaSolicitud: "2024-01-15",
    fechaEstimada: "2024-01-18",
    observaciones: "Cliente esperando, necesario para entrega urgente",
    solicitadoPor: "Juan Pérez",
  },
  {
    id: "2",
    numeroSolicitud: "SOL-2024-002",
    producto: {
      marca: "Ford",
      modelo: "Ranger",
      año: "2019-2023",
      codigo: "PAR-FOR-RAN-2019-002",
    },
    cantidad: 1,
    prioridad: "media",
    estado: "aprobada",
    fechaSolicitud: "2024-01-14",
    fechaEstimada: "2024-01-19",
    observaciones: "Stock de seguridad",
    solicitadoPor: "María González",
  },
  {
    id: "3",
    numeroSolicitud: "SOL-2024-003",
    producto: {
      marca: "Chevrolet",
      modelo: "Onix",
      año: "2021-2023",
      codigo: "PAR-CHE-ONI-2021-003",
    },
    cantidad: 3,
    prioridad: "baja",
    estado: "recibida",
    fechaSolicitud: "2024-01-10",
    fechaRecibida: "2024-01-13",
    observaciones: "Reposición de stock regular",
    solicitadoPor: "Carlos Rodríguez",
  },
]

export function Solicitudes() {
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>(mockSolicitudes)
  const [showNewRequest, setShowNewRequest] = useState(false)
  const [newRequest, setNewRequest] = useState({
    producto: "",
    cantidad: 1,
    prioridad: "media" as const,
    observaciones: "",
  })

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case "pendiente":
        return { color: "secondary", icon: Clock, label: "Pendiente" }
      case "aprobada":
        return { color: "default", icon: CheckCircle, label: "Aprobada" }
      case "en-preparacion":
        return { color: "default", icon: Package, label: "En Preparación" }
      case "enviada":
        return { color: "default", icon: Truck, label: "Enviada" }
      case "recibida":
        return { color: "default", icon: CheckCircle, label: "Recibida" }
      case "cancelada":
        return { color: "destructive", icon: AlertCircle, label: "Cancelada" }
      default:
        return { color: "outline", icon: Clock, label: "Desconocido" }
    }
  }

  const getPrioridadBadge = (prioridad: string) => {
    switch (prioridad) {
      case "urgente":
        return { color: "destructive", label: "Urgente" }
      case "alta":
        return { color: "secondary", label: "Alta" }
      case "media":
        return { color: "outline", label: "Media" }
      case "baja":
        return { color: "outline", label: "Baja" }
      default:
        return { color: "outline", label: "Media" }
    }
  }

  const handleSubmitRequest = () => {
    const nuevaSolicitud: Solicitud = {
      id: Date.now().toString(),
      numeroSolicitud: `SOL-2024-${String(solicitudes.length + 1).padStart(3, "0")}`,
      producto: {
        marca: "Toyota", // En una app real, esto vendría del producto seleccionado
        modelo: "Corolla",
        año: "2020-2023",
        codigo: newRequest.producto,
      },
      cantidad: newRequest.cantidad,
      prioridad: newRequest.prioridad,
      estado: "pendiente",
      fechaSolicitud: new Date().toISOString().split("T")[0],
      fechaEstimada: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      observaciones: newRequest.observaciones,
      solicitadoPor: "Usuario Actual",
    }

    setSolicitudes([nuevaSolicitud, ...solicitudes])
    setNewRequest({
      producto: "",
      cantidad: 1,
      prioridad: "media",
      observaciones: "",
    })
    setShowNewRequest(false)
  }

  const solicitudesPendientes = solicitudes.filter((s) =>
    ["pendiente", "aprobada", "en-preparacion", "enviada"].includes(s.estado),
  )
  const solicitudesCompletadas = solicitudes.filter((s) => ["recibida", "cancelada"].includes(s.estado))

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Gestión de Solicitudes</h1>
          <p className="text-muted-foreground">Administra las solicitudes de productos entre local y almacén</p>
        </div>

        <Dialog open={showNewRequest} onOpenChange={setShowNewRequest}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Nueva Solicitud
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Nueva Solicitud al Almacén</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="producto">Código del Producto</Label>
                <Input
                  id="producto"
                  placeholder="PAR-TOY-COR-2020-001"
                  value={newRequest.producto}
                  onChange={(e) => setNewRequest({ ...newRequest, producto: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="cantidad">Cantidad</Label>
                <Input
                  id="cantidad"
                  type="number"
                  min="1"
                  value={newRequest.cantidad}
                  onChange={(e) => setNewRequest({ ...newRequest, cantidad: Number.parseInt(e.target.value) || 1 })}
                />
              </div>

              <div>
                <Label htmlFor="prioridad">Prioridad</Label>
                <Select
                  value={newRequest.prioridad}
                  onValueChange={(value: any) => setNewRequest({ ...newRequest, prioridad: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="baja">Baja</SelectItem>
                    <SelectItem value="media">Media</SelectItem>
                    <SelectItem value="alta">Alta</SelectItem>
                    <SelectItem value="urgente">Urgente</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="observaciones">Observaciones</Label>
                <Textarea
                  id="observaciones"
                  placeholder="Información adicional sobre la solicitud..."
                  value={newRequest.observaciones}
                  onChange={(e) => setNewRequest({ ...newRequest, observaciones: e.target.value })}
                />
              </div>

              <div className="flex gap-2">
                <Button onClick={handleSubmitRequest} className="flex-1">
                  Enviar Solicitud
                </Button>
                <Button variant="outline" onClick={() => setShowNewRequest(false)}>
                  Cancelar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="pendientes" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pendientes">Pendientes ({solicitudesPendientes.length})</TabsTrigger>
          <TabsTrigger value="completadas">Completadas ({solicitudesCompletadas.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="pendientes" className="space-y-4">
          {solicitudesPendientes.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <ClipboardList className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No hay solicitudes pendientes</h3>
                <p className="text-muted-foreground">Todas las solicitudes han sido procesadas</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {solicitudesPendientes.map((solicitud) => {
                const estadoBadge = getEstadoBadge(solicitud.estado)
                const prioridadBadge = getPrioridadBadge(solicitud.prioridad)
                const EstadoIcon = estadoBadge.icon

                return (
                  <Card key={solicitud.id}>
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg">
                            {solicitud.producto.marca} {solicitud.producto.modelo}
                          </CardTitle>
                          <p className="text-sm text-muted-foreground">{solicitud.numeroSolicitud}</p>
                        </div>
                        <div className="flex gap-2">
                          <Badge variant={prioridadBadge.color as any}>{prioridadBadge.label}</Badge>
                          <Badge variant={estadoBadge.color as any} className="flex items-center gap-1">
                            <EstadoIcon className="h-3 w-3" />
                            {estadoBadge.label}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <p className="text-sm font-medium text-foreground">Producto</p>
                          <p className="text-sm text-muted-foreground">{solicitud.producto.codigo}</p>
                          <p className="text-sm text-muted-foreground">Cantidad: {solicitud.cantidad}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">Fechas</p>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            Solicitado: {solicitud.fechaSolicitud}
                          </div>
                          {solicitud.fechaEstimada && (
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              Estimado: {solicitud.fechaEstimada}
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">Detalles</p>
                          <p className="text-sm text-muted-foreground">Por: {solicitud.solicitadoPor}</p>
                          {solicitud.observaciones && (
                            <p className="text-sm text-muted-foreground mt-1">{solicitud.observaciones}</p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="completadas" className="space-y-4">
          {solicitudesCompletadas.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <CheckCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No hay solicitudes completadas</h3>
                <p className="text-muted-foreground">Las solicitudes completadas aparecerán aquí</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {solicitudesCompletadas.map((solicitud) => {
                const estadoBadge = getEstadoBadge(solicitud.estado)
                const prioridadBadge = getPrioridadBadge(solicitud.prioridad)
                const EstadoIcon = estadoBadge.icon

                return (
                  <Card key={solicitud.id} className="opacity-75">
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg">
                            {solicitud.producto.marca} {solicitud.producto.modelo}
                          </CardTitle>
                          <p className="text-sm text-muted-foreground">{solicitud.numeroSolicitud}</p>
                        </div>
                        <div className="flex gap-2">
                          <Badge variant={prioridadBadge.color as any}>{prioridadBadge.label}</Badge>
                          <Badge variant={estadoBadge.color as any} className="flex items-center gap-1">
                            <EstadoIcon className="h-3 w-3" />
                            {estadoBadge.label}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <p className="text-sm font-medium text-foreground">Producto</p>
                          <p className="text-sm text-muted-foreground">{solicitud.producto.codigo}</p>
                          <p className="text-sm text-muted-foreground">Cantidad: {solicitud.cantidad}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">Fechas</p>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            Solicitado: {solicitud.fechaSolicitud}
                          </div>
                          {solicitud.fechaRecibida && (
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <CheckCircle className="h-3 w-3" />
                              Recibido: {solicitud.fechaRecibida}
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">Detalles</p>
                          <p className="text-sm text-muted-foreground">Por: {solicitud.solicitadoPor}</p>
                          {solicitud.observaciones && (
                            <p className="text-sm text-muted-foreground mt-1">{solicitud.observaciones}</p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
