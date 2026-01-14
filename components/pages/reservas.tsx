"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Bookmark,
  Search,
  CheckCircle,
  XCircle,
  Clock,
  Phone,
  User,
  Package,
  Calendar,
  RefreshCw,
  MessageCircle,
  Copy
} from "lucide-react"
import { toast } from "sonner"
import { ReservaConDetalles, EstadoReserva } from "@/lib/types/stock"

export function Reservas() {
  const [reservas, setReservas] = useState<ReservaConDetalles[]>([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState("")
  const [filtroEstado, setFiltroEstado] = useState<EstadoReserva | "todos">("todos")
  const [reservaSeleccionada, setReservaSeleccionada] = useState<ReservaConDetalles | null>(null)
  const [dialogConfirmar, setDialogConfirmar] = useState(false)
  const [dialogCancelar, setDialogCancelar] = useState(false)
  const [dialogNotificar, setDialogNotificar] = useState(false)
  const [motivoCancelacion, setMotivoCancelacion] = useState("")
  const [procesando, setProcesando] = useState(false)
  const [mensajeEditable, setMensajeEditable] = useState("")

  useEffect(() => {
    cargarReservas()
  }, [filtroEstado])

  const cargarReservas = async () => {
    setCargando(true)
    try {
      const params = new URLSearchParams()
      if (filtroEstado !== "todos") {
        params.append("estado", filtroEstado)
      }

      const response = await fetch(`/api/reservas?${params.toString()}`)
      const result = await response.json()

      if (result.success) {
        setReservas(result.data)
      } else {
        toast.error("Error al cargar reservas")
      }
    } catch (error) {
      console.error("Error al cargar reservas:", error)
      toast.error("Error al cargar reservas")
    } finally {
      setCargando(false)
    }
  }

  const confirmarReserva = async () => {
    if (!reservaSeleccionada) return

    setProcesando(true)
    try {
      const response = await fetch(`/api/reservas/${reservaSeleccionada.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado: "confirmada" })
      })

      const result = await response.json()

      if (result.success) {
        toast.success("Reserva confirmada exitosamente")
        setDialogConfirmar(false)
        cargarReservas()

        // Actualizar notificaciones en el header
        window.dispatchEvent(new CustomEvent('reservaCreada'))
      } else {
        toast.error(result.message || "Error al confirmar reserva")
      }
    } catch (error) {
      console.error("Error al confirmar reserva:", error)
      toast.error("Error al confirmar reserva")
    } finally {
      setProcesando(false)
    }
  }

  const cancelarReserva = async () => {
    if (!reservaSeleccionada) return

    setProcesando(true)
    try {
      const response = await fetch(`/api/reservas/${reservaSeleccionada.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estado: "cancelada",
          motivo_cancelacion: motivoCancelacion
        })
      })

      const result = await response.json()

      if (result.success) {
        toast.success("Reserva cancelada")
        setDialogCancelar(false)
        setMotivoCancelacion("")
        cargarReservas()

        // Actualizar notificaciones en el header
        window.dispatchEvent(new CustomEvent('reservaCreada'))
      } else {
        toast.error(result.message || "Error al cancelar reserva")
      }
    } catch (error) {
      console.error("Error al cancelar reserva:", error)
      toast.error("Error al cancelar reserva")
    } finally {
      setProcesando(false)
    }
  }

  const abrirDialogConfirmar = (reserva: ReservaConDetalles) => {
    setReservaSeleccionada(reserva)
    setDialogConfirmar(true)
  }

  const abrirDialogCancelar = (reserva: ReservaConDetalles) => {
    setReservaSeleccionada(reserva)
    setDialogCancelar(true)
  }

  const abrirDialogNotificar = (reserva: ReservaConDetalles) => {
    setReservaSeleccionada(reserva)
    setMensajeEditable(generarMensajeWhatsApp(reserva))
    setDialogNotificar(true)
  }

  const generarMensajeWhatsApp = (reserva: ReservaConDetalles) => {
    const fechaVencimiento = new Date(reserva.fecha_vencimiento)
    const producto = reserva.producto.vehiculo_descripcion ||
                    `${reserva.producto.marca} ${reserva.producto.modelo}`

    return `Hola ${reserva.cliente_nombre}! 👋

Te confirmamos tu reserva en LCDP - Exclusivos:

📦 *Producto:* ${producto}
🔢 *Código:* ${reserva.producto.codigo}
📊 *Cantidad:* ${reserva.cantidad} ${reserva.cantidad === 1 ? 'unidad' : 'unidades'}

⏰ *Válida hasta:* ${fechaVencimiento.toLocaleDateString('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
})}

Por favor confirmanos si venís a retirar el producto. Cualquier consulta, estamos a tu disposición.

Saludos! 🚗✨`
  }

  const copiarMensaje = () => {
    if (!reservaSeleccionada) return

    navigator.clipboard.writeText(mensajeEditable)
    toast.success('Mensaje copiado al portapapeles')
  }

  const abrirWhatsApp = () => {
    if (!reservaSeleccionada) return

    const telefono = reservaSeleccionada.cliente_telefono.replace(/\D/g, '') // Quitar caracteres no numéricos
    const url = `https://wa.me/549${telefono}?text=${encodeURIComponent(mensajeEditable)}`
    window.open(url, '_blank')
    toast.success('Abriendo WhatsApp...')
  }

  const getEstadoBadge = (estado: EstadoReserva) => {
    const badges = {
      pendiente: <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-300">
        <Clock className="h-3 w-3 mr-1" />
        Pendiente
      </Badge>,
      confirmada: <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
        <CheckCircle className="h-3 w-3 mr-1" />
        Confirmada
      </Badge>,
      cancelada: <Badge variant="outline" className="bg-red-50 text-red-700 border-red-300">
        <XCircle className="h-3 w-3 mr-1" />
        Cancelada
      </Badge>,
      vencida: <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-300">
        <Clock className="h-3 w-3 mr-1" />
        Vencida
      </Badge>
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

  const reservasFiltradas = reservas.filter(reserva => {
    const searchLower = busqueda.toLowerCase()
    return (
      reserva.cliente_nombre.toLowerCase().includes(searchLower) ||
      reserva.cliente_telefono.includes(searchLower) ||
      reserva.producto.codigo.toLowerCase().includes(searchLower) ||
      reserva.producto.marca.toLowerCase().includes(searchLower)
    )
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Bookmark className="h-8 w-8 text-blue-600" />
            Reservas
          </h1>
          <p className="text-muted-foreground mt-1">
            Gestiona las reservas de productos para clientes
          </p>
        </div>

        <Button onClick={cargarReservas} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Actualizar
        </Button>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por cliente, teléfono o código..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="flex gap-2">
              {(["todos", "pendiente", "confirmada", "cancelada", "vencida"] as const).map((estado) => (
                <Button
                  key={estado}
                  variant={filtroEstado === estado ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFiltroEstado(estado)}
                  className="capitalize"
                >
                  {estado === "todos" ? "Todas" : estado}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabla de reservas */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            {reservasFiltradas.length} Reserva{reservasFiltradas.length !== 1 ? "s" : ""}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {cargando ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <p className="text-sm text-muted-foreground mt-2">Cargando reservas...</p>
            </div>
          ) : reservasFiltradas.length === 0 ? (
            <div className="text-center py-12">
              <Bookmark className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No hay reservas que mostrar</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Contacto</TableHead>
                    <TableHead>Cantidad</TableHead>
                    <TableHead>Vendedor</TableHead>
                    <TableHead>Fecha Reserva</TableHead>
                    <TableHead>Vencimiento</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reservasFiltradas.map((reserva) => (
                    <TableRow key={reserva.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm">
                            {reserva.producto.vehiculo_descripcion ||
                             `${reserva.producto.marca} ${reserva.producto.modelo}`}
                          </p>
                          <code className="text-xs text-muted-foreground">
                            {reserva.producto.codigo}
                          </code>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          {reserva.cliente_nombre}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4 text-muted-foreground" />
                          {reserva.cliente_telefono}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 text-muted-foreground" />
                          {reserva.cantidad}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {reserva.vendedor}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {formatearFecha(reserva.fecha_reserva)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {formatearFecha(reserva.fecha_vencimiento)}
                        </div>
                      </TableCell>
                      <TableCell>
                        {getEstadoBadge(reserva.estado)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-2 justify-end">
                          {(reserva.estado === "pendiente" || reserva.estado === "confirmada") && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-blue-300 text-blue-700 hover:bg-blue-50"
                              onClick={() => abrirDialogNotificar(reserva)}
                            >
                              <MessageCircle className="h-3 w-3 mr-1" />
                              Notificar
                            </Button>
                          )}
                          {reserva.estado === "pendiente" && (
                            <>
                              <Button
                                size="sm"
                                variant="default"
                                className="bg-green-600 hover:bg-green-700"
                                onClick={() => abrirDialogConfirmar(reserva)}
                              >
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Confirmar
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => abrirDialogCancelar(reserva)}
                              >
                                <XCircle className="h-3 w-3 mr-1" />
                                Cancelar
                              </Button>
                            </>
                          )}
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

      {/* Dialog Confirmar */}
      <Dialog open={dialogConfirmar} onOpenChange={setDialogConfirmar}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Confirmar Reserva
            </DialogTitle>
          </DialogHeader>

          {reservaSeleccionada && (
            <div className="space-y-4 py-4">
              <p>
                ¿Confirmar la reserva de <strong>{reservaSeleccionada.cliente_nombre}</strong>?
              </p>

              <div className="bg-muted/50 rounded-lg p-3 space-y-1 text-sm">
                <p><strong>Producto:</strong> {reservaSeleccionada.producto.codigo}</p>
                <p><strong>Cantidad:</strong> {reservaSeleccionada.cantidad} unidades</p>
                <p><strong>Teléfono:</strong> {reservaSeleccionada.cliente_telefono}</p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogConfirmar(false)}
              disabled={procesando}
            >
              Cancelar
            </Button>
            <Button
              onClick={confirmarReserva}
              disabled={procesando}
              className="bg-green-600 hover:bg-green-700"
            >
              {procesando ? "Confirmando..." : "Confirmar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Cancelar */}
      <Dialog open={dialogCancelar} onOpenChange={setDialogCancelar}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-red-600" />
              Cancelar Reserva
            </DialogTitle>
          </DialogHeader>

          {reservaSeleccionada && (
            <div className="space-y-4 py-4">
              <p>
                ¿Cancelar la reserva de <strong>{reservaSeleccionada.cliente_nombre}</strong>?
              </p>

              <div className="space-y-2">
                <Label htmlFor="motivo">Motivo de cancelación (opcional)</Label>
                <Textarea
                  id="motivo"
                  placeholder="Ej: Cliente desistió, producto no disponible, etc."
                  rows={3}
                  value={motivoCancelacion}
                  onChange={(e) => setMotivoCancelacion(e.target.value)}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDialogCancelar(false)
                setMotivoCancelacion("")
              }}
              disabled={procesando}
            >
              Volver
            </Button>
            <Button
              onClick={cancelarReserva}
              disabled={procesando}
              variant="destructive"
            >
              {procesando ? "Cancelando..." : "Cancelar Reserva"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Notificar Cliente */}
      <Dialog open={dialogNotificar} onOpenChange={setDialogNotificar}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-blue-600" />
              Notificar Cliente
            </DialogTitle>
          </DialogHeader>

          {reservaSeleccionada && (
            <div className="space-y-4 py-4">
              <p className="text-sm text-muted-foreground">
                Editá y enviá este mensaje a <strong>{reservaSeleccionada.cliente_nombre}</strong> para confirmar su reserva:
              </p>

              {/* Mensaje editable */}
              <div className="space-y-2">
                <Label htmlFor="mensaje-whatsapp">Mensaje de WhatsApp</Label>
                <Textarea
                  id="mensaje-whatsapp"
                  value={mensajeEditable}
                  onChange={(e) => setMensajeEditable(e.target.value)}
                  rows={12}
                  className="font-mono text-sm resize-none"
                  placeholder="Escribe tu mensaje aquí..."
                />
                <p className="text-xs text-muted-foreground">
                  Podés editar el mensaje antes de enviarlo
                </p>
              </div>

              {/* Información de contacto */}
              <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-3 text-sm">
                <p className="flex items-center gap-2 text-blue-800 dark:text-blue-200">
                  <Phone className="h-4 w-4" />
                  <strong>Teléfono:</strong> {reservaSeleccionada.cliente_telefono}
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setDialogNotificar(false)}
              className="w-full sm:w-auto"
            >
              Cerrar
            </Button>
            <Button
              variant="outline"
              onClick={copiarMensaje}
              className="w-full sm:w-auto"
            >
              <Copy className="h-4 w-4 mr-2" />
              Copiar Mensaje
            </Button>
            <Button
              onClick={abrirWhatsApp}
              className="w-full sm:w-auto bg-green-600 hover:bg-green-700"
            >
              <MessageCircle className="h-4 w-4 mr-2" />
              Abrir WhatsApp
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
