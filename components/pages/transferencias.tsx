"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Plus,
  Clock,
  Truck,
  CheckCircle,
  AlertCircle,
  Calendar,
  Package,
  ArrowRightLeft,
  Warehouse,
  XCircle,
  PlayCircle
} from "lucide-react"
import { toast } from "sonner"
import { TransferenciaConDetalles, EstadoTransferencia, Almacen, ProductoConStock } from "@/lib/types/stock"

export function Transferencias() {
  const [transferencias, setTransferencias] = useState<TransferenciaConDetalles[]>([])
  const [cargando, setCargando] = useState(true)
  const [showNewTransfer, setShowNewTransfer] = useState(false)
  const [procesando, setProcesando] = useState(false)

  // Estados para el formulario de nueva transferencia
  const [productos, setProductos] = useState<ProductoConStock[]>([])
  const [almacenes, setAlmacenes] = useState<Almacen[]>([])
  const [busquedaProducto, setBusquedaProducto] = useState("")
  const [productoSeleccionadoData, setProductoSeleccionadoData] = useState<ProductoConStock | null>(null)
  const [newTransfer, setNewTransfer] = useState({
    producto_id: "",
    almacen_origen_id: "",
    almacen_destino_id: "",
    cantidad: 1,
    motivo: "",
    notas: "",
  })

  // Estados para diálogo de cancelación
  const [dialogCancelar, setDialogCancelar] = useState(false)
  const [transferenciaSeleccionada, setTransferenciaSeleccionada] = useState<TransferenciaConDetalles | null>(null)
  const [motivoCancelacion, setMotivoCancelacion] = useState("")

  useEffect(() => {
    cargarTransferencias()
    cargarAlmacenes()
  }, [])

  useEffect(() => {
    if (showNewTransfer && busquedaProducto.length >= 2) {
      buscarProductos()
    }
  }, [busquedaProducto])

  const cargarTransferencias = async () => {
    setCargando(true)
    try {
      const response = await fetch('/api/transferencias')
      const result = await response.json()

      if (result.success) {
        setTransferencias(result.data)
      } else {
        toast.error('Error al cargar transferencias')
      }
    } catch (error) {
      console.error('Error al cargar transferencias:', error)
      toast.error('Error al cargar transferencias')
    } finally {
      setCargando(false)
    }
  }

  const cargarAlmacenes = async () => {
    try {
      const response = await fetch('/api/almacenes')
      const result = await response.json()

      if (result.success) {
        setAlmacenes(result.data)
      }
    } catch (error) {
      console.error('Error al cargar almacenes:', error)
    }
  }

  const buscarProductos = async () => {
    try {
      const response = await fetch(`/api/productos?q=${encodeURIComponent(busquedaProducto)}&incluir_stock=true&limit=50`)
      const result = await response.json()

      if (result.success) {
        setProductos(result.data)
      }
    } catch (error) {
      console.error('Error al buscar productos:', error)
    }
  }

  const crearTransferencia = async () => {
    if (!newTransfer.producto_id || !newTransfer.almacen_origen_id || !newTransfer.almacen_destino_id) {
      toast.error('Por favor complete todos los campos requeridos')
      return
    }

    if (newTransfer.cantidad <= 0) {
      toast.error('La cantidad debe ser mayor a 0')
      return
    }

    setProcesando(true)

    try {
      const response = await fetch('/api/transferencias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newTransfer,
          solicitante: 'Usuario Sistema' // TODO: Obtener usuario actual
        })
      })

      const result = await response.json()

      if (result.success) {
        toast.success('Transferencia creada exitosamente')
        setShowNewTransfer(false)
        resetForm()
        cargarTransferencias()
      } else {
        toast.error(result.error || 'Error al crear transferencia')
      }
    } catch (error) {
      console.error('Error al crear transferencia:', error)
      toast.error('Error al crear transferencia')
    } finally {
      setProcesando(false)
    }
  }

  const ejecutarAccion = async (id: string, accion: 'iniciar' | 'completar' | 'cancelar') => {
    setProcesando(true)

    try {
      const response = await fetch(`/api/transferencias/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accion,
          motivo_cancelacion: accion === 'cancelar' ? motivoCancelacion : undefined
        })
      })

      const result = await response.json()

      if (result.success) {
        const mensajes = {
          iniciar: 'Transferencia iniciada. Stock descontado del origen.',
          completar: 'Transferencia completada. Stock sumado al destino.',
          cancelar: 'Transferencia cancelada.'
        }
        toast.success(mensajes[accion])
        setDialogCancelar(false)
        setMotivoCancelacion("")
        cargarTransferencias()
      } else {
        toast.error(result.error || 'Error al ejecutar la acción')
      }
    } catch (error) {
      console.error('Error al ejecutar acción:', error)
      toast.error('Error al ejecutar la acción')
    } finally {
      setProcesando(false)
    }
  }

  const resetForm = () => {
    setNewTransfer({
      producto_id: "",
      almacen_origen_id: "",
      almacen_destino_id: "",
      cantidad: 1,
      motivo: "",
      notas: "",
    })
    setProductoSeleccionadoData(null)
    setBusquedaProducto("")
    setProductos([])
  }

  const getEstadoBadge = (estado: EstadoTransferencia) => {
    const badges = {
      pendiente: {
        color: "secondary",
        icon: Clock,
        label: "Pendiente",
        className: "bg-yellow-50 text-yellow-700 border-yellow-300"
      },
      en_transito: {
        color: "default",
        icon: Truck,
        label: "En Tránsito",
        className: "bg-blue-50 text-blue-700 border-blue-300"
      },
      completada: {
        color: "default",
        icon: CheckCircle,
        label: "Completada",
        className: "bg-green-50 text-green-700 border-green-300"
      },
      cancelada: {
        color: "destructive",
        icon: XCircle,
        label: "Cancelada",
        className: "bg-red-50 text-red-700 border-red-300"
      },
    }
    return badges[estado]
  }

  const formatearFecha = (fecha: Date | string) => {
    const date = new Date(fecha)
    return date.toLocaleString("es-AR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    })
  }

  const calcularTiempoEnTransito = (fechaInicio: Date | string) => {
    const ahora = new Date()
    const inicio = new Date(fechaInicio)
    const diffMs = ahora.getTime() - inicio.getTime()
    const diffHoras = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDias = Math.floor(diffHoras / 24)

    if (diffDias > 0) {
      return `${diffDias} día${diffDias > 1 ? 's' : ''}`
    } else if (diffHoras > 0) {
      return `${diffHoras} hora${diffHoras > 1 ? 's' : ''}`
    } else {
      return 'Hace menos de 1 hora'
    }
  }

  const getStockOrigen = (productoId: string, almacenId: string) => {
    const producto = productos.find(p => p.id === productoId)
    if (!producto) return 0

    const stock = producto.stock_por_almacen?.find(s => s.almacen_id === almacenId)
    return stock?.cantidad || 0
  }

  const transferenciasPendientes = transferencias.filter(t => t.estado === 'pendiente')
  const transferenciasEnTransito = transferencias.filter(t => t.estado === 'en_transito')
  const transferenciasCompletadas = transferencias.filter(t => ['completada', 'cancelada'].includes(t.estado))

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Gestión de Transferencias</h1>
          <p className="text-muted-foreground">Administra las transferencias de productos entre almacenes</p>
        </div>

        <Button onClick={() => setShowNewTransfer(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Nueva Transferencia
        </Button>
      </div>

      <Tabs defaultValue="pendientes" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pendientes">
            Pendientes ({transferenciasPendientes.length})
          </TabsTrigger>
          <TabsTrigger value="en-transito">
            En Tránsito ({transferenciasEnTransito.length})
          </TabsTrigger>
          <TabsTrigger value="completadas">
            Completadas ({transferenciasCompletadas.length})
          </TabsTrigger>
        </TabsList>

        {/* Tab Pendientes */}
        <TabsContent value="pendientes" className="space-y-4">
          {cargando ? (
            <Card>
              <CardContent className="text-center py-12">
                <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4 animate-pulse" />
                <p className="text-muted-foreground">Cargando transferencias...</p>
              </CardContent>
            </Card>
          ) : transferenciasPendientes.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No hay transferencias pendientes</h3>
                <p className="text-muted-foreground">Crea una nueva transferencia para comenzar</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {transferenciasPendientes.map((transferencia) => {
                const estadoBadge = getEstadoBadge(transferencia.estado)
                const EstadoIcon = estadoBadge.icon

                return (
                  <Card key={transferencia.id}>
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg flex items-center gap-2">
                            <ArrowRightLeft className="h-5 w-5 text-blue-600" />
                            {transferencia.numero_transferencia}
                          </CardTitle>
                          <p className="text-sm text-muted-foreground mt-1">
                            {transferencia.producto.vehiculo_descripcion || `${transferencia.producto.marca} ${transferencia.producto.modelo}`}
                          </p>
                        </div>
                        <Badge variant="outline" className={estadoBadge.className}>
                          <EstadoIcon className="h-3 w-3 mr-1" />
                          {estadoBadge.label}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                          <p className="text-sm font-medium text-foreground">Producto</p>
                          <p className="text-xs font-mono text-muted-foreground">{transferencia.producto.codigo}</p>
                          <p className="text-sm text-muted-foreground">Cantidad: {transferencia.cantidad}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">Origen</p>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Warehouse className="h-3 w-3" />
                            {transferencia.almacen_origen.nombre}
                          </div>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">Destino</p>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Warehouse className="h-3 w-3" />
                            {transferencia.almacen_destino.nombre}
                          </div>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">Detalles</p>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            {formatearFecha(transferencia.fecha_solicitud)}
                          </div>
                          <p className="text-xs text-muted-foreground">Por: {transferencia.solicitante}</p>
                        </div>
                      </div>

                      {transferencia.motivo && (
                        <div className="mt-3 p-2 bg-muted/50 rounded text-sm">
                          <span className="font-medium">Motivo:</span> {transferencia.motivo}
                        </div>
                      )}

                      <div className="flex gap-2 mt-4">
                        <Button
                          size="sm"
                          onClick={() => ejecutarAccion(transferencia.id, 'iniciar')}
                          disabled={procesando}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          <PlayCircle className="h-4 w-4 mr-2" />
                          Iniciar Transferencia
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setTransferenciaSeleccionada(transferencia)
                            setDialogCancelar(true)
                          }}
                          disabled={procesando}
                        >
                          <XCircle className="h-4 w-4 mr-2" />
                          Cancelar
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* Tab En Tránsito */}
        <TabsContent value="en-transito" className="space-y-4">
          {transferenciasEnTransito.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <Truck className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No hay transferencias en tránsito</h3>
                <p className="text-muted-foreground">Las transferencias iniciadas aparecerán aquí</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {transferenciasEnTransito.map((transferencia) => {
                const estadoBadge = getEstadoBadge(transferencia.estado)
                const EstadoIcon = estadoBadge.icon

                return (
                  <Card key={transferencia.id} className="border-blue-200">
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg flex items-center gap-2">
                            <Truck className="h-5 w-5 text-blue-600" />
                            {transferencia.numero_transferencia}
                          </CardTitle>
                          <p className="text-sm text-muted-foreground mt-1">
                            {transferencia.producto.vehiculo_descripcion || `${transferencia.producto.marca} ${transferencia.producto.modelo}`}
                          </p>
                        </div>
                        <Badge variant="outline" className={estadoBadge.className}>
                          <EstadoIcon className="h-3 w-3 mr-1" />
                          {estadoBadge.label}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                          <p className="text-sm font-medium text-foreground">Producto</p>
                          <p className="text-xs font-mono text-muted-foreground">{transferencia.producto.codigo}</p>
                          <p className="text-sm text-muted-foreground">Cantidad: {transferencia.cantidad}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">Origen</p>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Warehouse className="h-3 w-3" />
                            {transferencia.almacen_origen.nombre}
                          </div>
                          <p className="text-xs text-red-600">Stock descontado</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">Destino</p>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Warehouse className="h-3 w-3" />
                            {transferencia.almacen_destino.nombre}
                          </div>
                          <p className="text-xs text-orange-600">Esperando recepción</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">En tránsito</p>
                          <p className="text-sm text-blue-600 font-medium">
                            {calcularTiempoEnTransito(transferencia.fecha_inicio_transito!)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Iniciado: {formatearFecha(transferencia.fecha_inicio_transito!)}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2 mt-4">
                        <Button
                          size="sm"
                          onClick={() => ejecutarAccion(transferencia.id, 'completar')}
                          disabled={procesando}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Confirmar Recepción
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* Tab Completadas */}
        <TabsContent value="completadas" className="space-y-4">
          {transferenciasCompletadas.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <CheckCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No hay transferencias completadas</h3>
                <p className="text-muted-foreground">Las transferencias completadas aparecerán aquí</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {transferenciasCompletadas.map((transferencia) => {
                const estadoBadge = getEstadoBadge(transferencia.estado)
                const EstadoIcon = estadoBadge.icon

                return (
                  <Card key={transferencia.id} className="opacity-75">
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg">{transferencia.numero_transferencia}</CardTitle>
                          <p className="text-sm text-muted-foreground mt-1">
                            {transferencia.producto.vehiculo_descripcion || `${transferencia.producto.marca} ${transferencia.producto.modelo}`}
                          </p>
                        </div>
                        <Badge variant="outline" className={estadoBadge.className}>
                          <EstadoIcon className="h-3 w-3 mr-1" />
                          {estadoBadge.label}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                          <p className="text-sm font-medium text-foreground">Producto</p>
                          <p className="text-xs font-mono text-muted-foreground">{transferencia.producto.codigo}</p>
                          <p className="text-sm text-muted-foreground">Cantidad: {transferencia.cantidad}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">Ruta</p>
                          <p className="text-sm text-muted-foreground">
                            {transferencia.almacen_origen.nombre} → {transferencia.almacen_destino.nombre}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">Fechas</p>
                          <p className="text-xs text-muted-foreground">
                            Solicitada: {formatearFecha(transferencia.fecha_solicitud)}
                          </p>
                          {transferencia.fecha_completada && (
                            <p className="text-xs text-green-600">
                              Completada: {formatearFecha(transferencia.fecha_completada)}
                            </p>
                          )}
                          {transferencia.fecha_cancelacion && (
                            <p className="text-xs text-red-600">
                              Cancelada: {formatearFecha(transferencia.fecha_cancelacion)}
                            </p>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">Solicitante</p>
                          <p className="text-sm text-muted-foreground">{transferencia.solicitante}</p>
                        </div>
                      </div>

                      {transferencia.motivo_cancelacion && (
                        <div className="mt-3 p-2 bg-red-50 dark:bg-red-950/30 rounded text-sm text-red-800 dark:text-red-200">
                          <span className="font-medium">Motivo de cancelación:</span> {transferencia.motivo_cancelacion}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Dialog Nueva Transferencia */}
      <Dialog open={showNewTransfer} onOpenChange={setShowNewTransfer}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5" />
              Nueva Transferencia
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Selector de Producto */}
            {!productoSeleccionadoData ? (
              <div>
                <Label htmlFor="busqueda-producto">Buscar Producto *</Label>
                <Input
                  id="busqueda-producto"
                  placeholder="Buscar por código, marca, modelo..."
                  value={busquedaProducto}
                  onChange={(e) => setBusquedaProducto(e.target.value)}
                  autoFocus
                />
                {productos.length > 0 && (
                  <div className="mt-2 max-h-60 overflow-y-auto border rounded-md shadow-lg">
                    {productos.map((producto) => (
                      <button
                        key={producto.id}
                        type="button"
                        onClick={() => {
                          setNewTransfer({ ...newTransfer, producto_id: producto.id })
                          setProductoSeleccionadoData(producto)
                          setBusquedaProducto("")
                          setProductos([])
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-accent hover:text-accent-foreground text-sm border-b last:border-b-0 transition-colors"
                      >
                        <div className="font-medium">{producto.codigo}</div>
                        <div className="text-xs text-muted-foreground">
                          {producto.vehiculo_descripcion || `${producto.marca} ${producto.modelo}`}
                          {" - "}Stock total: {producto.stock_total}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                {busquedaProducto.length > 0 && busquedaProducto.length < 2 && (
                  <p className="text-xs text-muted-foreground mt-1">Escribe al menos 2 caracteres para buscar</p>
                )}
              </div>
            ) : (
              <div>
                <Label>Producto Seleccionado</Label>
                <div className="bg-green-50 dark:bg-green-950/30 border-2 border-green-200 dark:border-green-800 p-4 rounded-lg mt-2">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <p className="font-semibold text-sm">{productoSeleccionadoData.codigo}</p>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {productoSeleccionadoData.vehiculo_descripcion || `${productoSeleccionadoData.marca} ${productoSeleccionadoData.modelo}`}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Stock total: {productoSeleccionadoData.stock_total} unidades
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setNewTransfer({ ...newTransfer, producto_id: "" })
                        setProductoSeleccionadoData(null)
                        setBusquedaProducto("")
                        setProductos([])
                      }}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <XCircle className="h-4 w-4 mr-1" />
                      Cambiar
                    </Button>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              {/* Almacén Origen */}
              <div>
                <Label htmlFor="almacen-origen">Almacén de Origen</Label>
                <Select value={newTransfer.almacen_origen_id} onValueChange={(value) => setNewTransfer({ ...newTransfer, almacen_origen_id: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar almacén" />
                  </SelectTrigger>
                  <SelectContent>
                    {almacenes.map((almacen) => (
                      <SelectItem key={almacen.id} value={almacen.id}>
                        {almacen.nombre} ({almacen.tipo})
                        {productoSeleccionadoData && (
                          <span className="ml-2 text-xs">
                            Stock: {productoSeleccionadoData.stock_por_almacen?.find(s => s.almacen_id === almacen.id)?.cantidad || 0}
                          </span>
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {newTransfer.almacen_origen_id && productoSeleccionadoData && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Stock disponible: {getStockOrigen(productoSeleccionadoData.id, newTransfer.almacen_origen_id)} unidades
                  </p>
                )}
              </div>

              {/* Almacén Destino */}
              <div>
                <Label htmlFor="almacen-destino">Almacén de Destino</Label>
                <Select value={newTransfer.almacen_destino_id} onValueChange={(value) => setNewTransfer({ ...newTransfer, almacen_destino_id: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar almacén" />
                  </SelectTrigger>
                  <SelectContent>
                    {almacenes.map((almacen) => (
                      <SelectItem key={almacen.id} value={almacen.id}>
                        {almacen.nombre} ({almacen.tipo})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Cantidad */}
            <div>
              <Label htmlFor="cantidad">Cantidad</Label>
              <Input
                id="cantidad"
                type="number"
                min="1"
                value={newTransfer.cantidad}
                onChange={(e) => setNewTransfer({ ...newTransfer, cantidad: parseInt(e.target.value) || 1 })}
              />
            </div>

            {/* Motivo */}
            <div>
              <Label htmlFor="motivo">Motivo (opcional)</Label>
              <Input
                id="motivo"
                placeholder="Venta, reposición, reorganización..."
                value={newTransfer.motivo}
                onChange={(e) => setNewTransfer({ ...newTransfer, motivo: e.target.value })}
              />
            </div>

            {/* Notas */}
            <div>
              <Label htmlFor="notas">Notas adicionales (opcional)</Label>
              <Textarea
                id="notas"
                placeholder="Información adicional sobre la transferencia..."
                value={newTransfer.notas}
                onChange={(e) => setNewTransfer({ ...newTransfer, notas: e.target.value })}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowNewTransfer(false); resetForm(); }}>
              Cancelar
            </Button>
            <Button onClick={crearTransferencia} disabled={procesando}>
              {procesando ? 'Creando...' : 'Crear Transferencia'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Cancelar Transferencia */}
      <Dialog open={dialogCancelar} onOpenChange={setDialogCancelar}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancelar Transferencia</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              ¿Estás seguro de que deseas cancelar la transferencia {transferenciaSeleccionada?.numero_transferencia}?
            </p>
            <div>
              <Label htmlFor="motivo-cancelacion">Motivo de cancelación</Label>
              <Textarea
                id="motivo-cancelacion"
                placeholder="Explica por qué se cancela esta transferencia..."
                value={motivoCancelacion}
                onChange={(e) => setMotivoCancelacion(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogCancelar(false)}>
              Volver
            </Button>
            <Button
              variant="destructive"
              onClick={() => transferenciaSeleccionada && ejecutarAccion(transferenciaSeleccionada.id, 'cancelar')}
              disabled={procesando}
            >
              Cancelar Transferencia
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
