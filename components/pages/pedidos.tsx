"use client"

import { useState, useEffect } from "react"
import { Search, Plus, Trash2, FileText, Download, Eye, Edit, ShoppingCart, Package, CheckCircle, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { ProductoConStock, PedidoConDetalles, Pedido, EstadoPedido } from "@/lib/types/stock"

interface LineaPedido {
  producto_id: string
  producto?: ProductoConStock
  cantidad: number
  precio_unitario: number
  stock_glass: number
  disponible_fabrica: number
  notas?: string
}

export function Pedidos() {
  const [activeTab, setActiveTab] = useState<'nuevo' | 'historial'>('nuevo')

  // Estados para el formulario de nuevo pedido
  const [clienteNombre, setClienteNombre] = useState('')
  const [clienteTelefono, setClienteTelefono] = useState('')
  const [notasPedido, setNotasPedido] = useState('')
  const [lineas, setLineas] = useState<LineaPedido[]>([])

  // Estados para búsqueda de productos
  const [busqueda, setBusqueda] = useState('')
  const [productos, setProductos] = useState<ProductoConStock[]>([])
  const [buscando, setBuscando] = useState(false)
  const [mostrarDialogBusqueda, setMostrarDialogBusqueda] = useState(false)

  // Estados para historial
  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [pedidoSeleccionado, setPedidoSeleccionado] = useState<PedidoConDetalles | null>(null)
  const [mostrarDialogDetalle, setMostrarDialogDetalle] = useState(false)
  const [cargandoPedidos, setCargandoPedidos] = useState(false)
  const [guardandoPedido, setGuardandoPedido] = useState(false)

  // Estados para filtros
  const [filtroEstado, setFiltroEstado] = useState<EstadoPedido | ''>('')

  // Cargar pedidos del historial
  const cargarPedidos = async () => {
    setCargandoPedidos(true)
    try {
      const queryParams = new URLSearchParams()
      if (filtroEstado) queryParams.append('estado', filtroEstado)

      const response = await fetch(`/api/pedidos?${queryParams}`)
      const data = await response.json()

      if (data.success) {
        setPedidos(data.data)
      } else {
        toast.error('Error al cargar pedidos')
      }
    } catch (error) {
      toast.error('Error al cargar pedidos')
    } finally {
      setCargandoPedidos(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'historial') {
      cargarPedidos()
    }
  }, [activeTab, filtroEstado])

  // Buscar productos
  const buscarProductos = async () => {
    if (!busqueda.trim()) {
      toast.error('Ingrese un código o modelo para buscar')
      return
    }

    setBuscando(true)
    try {
      const response = await fetch(
        `/api/productos/buscar?q=${encodeURIComponent(busqueda)}&limit=50`
      )
      const data = await response.json()

      if (data.success) {
        if (data.data.length === 0) {
          toast.info('No se encontraron productos')
        } else {
          setProductos(data.data)
          setMostrarDialogBusqueda(true)
        }
      } else {
        toast.error('Error al buscar productos')
      }
    } catch (error) {
      toast.error('Error al buscar productos')
    } finally {
      setBuscando(false)
    }
  }

  // Agregar producto al pedido
  const agregarProducto = (producto: ProductoConStock) => {
    if (lineas.length >= 14) {
      toast.error('No se pueden agregar más de 14 líneas al pedido')
      return
    }

    // Verificar si el producto ya está en el pedido
    const yaExiste = lineas.find(l => l.producto_id === producto.id)
    if (yaExiste) {
      toast.error('Este producto ya está en el pedido')
      return
    }

    const nuevaLinea: LineaPedido = {
      producto_id: producto.id,
      producto: producto,
      cantidad: 1,
      precio_unitario: Number(producto.precio_costo || 0),
      stock_glass: producto.stock_total || 0,
      disponible_fabrica: 0,
      notas: ''
    }

    setLineas([...lineas, nuevaLinea])
    setMostrarDialogBusqueda(false)
    setBusqueda('')
    setProductos([])
    toast.success('Producto agregado al pedido')
  }

  // Eliminar línea del pedido
  const eliminarLinea = (index: number) => {
    const nuevasLineas = lineas.filter((_, i) => i !== index)
    setLineas(nuevasLineas)
    toast.success('Línea eliminada')
  }

  // Actualizar campo de una línea
  const actualizarLinea = (index: number, campo: keyof LineaPedido, valor: any) => {
    const nuevasLineas = [...lineas]
    nuevasLineas[index] = { ...nuevasLineas[index], [campo]: valor }
    setLineas(nuevasLineas)
  }

  // Calcular total del pedido
  const calcularTotal = () => {
    return lineas.reduce((sum, linea) => {
      return sum + (linea.cantidad * linea.precio_unitario)
    }, 0)
  }

  // Guardar pedido
  const guardarPedido = async () => {
    // Validaciones
    if (!clienteNombre.trim()) {
      toast.error('Ingrese el nombre del cliente')
      return
    }

    if (!clienteTelefono.trim()) {
      toast.error('Ingrese el teléfono del cliente')
      return
    }

    if (lineas.length === 0) {
      toast.error('Agregue al menos una línea al pedido')
      return
    }

    // Validar que todas las líneas tengan cantidad > 0
    const lineaSinCantidad = lineas.find(l => l.cantidad <= 0)
    if (lineaSinCantidad) {
      toast.error('Todas las líneas deben tener cantidad mayor a 0')
      return
    }

    setGuardandoPedido(true)
    const toastId = toast.loading('Guardando pedido...')

    try {
      const response = await fetch('/api/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cliente_nombre: clienteNombre,
          cliente_telefono: clienteTelefono,
          notas: notasPedido,
          detalles: lineas.map(l => ({
            producto_id: l.producto_id,
            cantidad: l.cantidad,
            precio_unitario: l.precio_unitario,
            stock_glass: l.stock_glass,
            disponible_fabrica: l.disponible_fabrica,
            notas: l.notas
          }))
        })
      })

      const data = await response.json()

      if (data.success) {
        toast.success(`Pedido ${data.data.numero_pedido} creado exitosamente`, { id: toastId })
        // Limpiar formulario
        setClienteNombre('')
        setClienteTelefono('')
        setNotasPedido('')
        setLineas([])
        // Cambiar a historial
        setTimeout(() => setActiveTab('historial'), 500)
      } else {
        toast.error(data.error || 'Error al guardar pedido', { id: toastId })
      }
    } catch (error) {
      toast.error('Error al guardar pedido', { id: toastId })
    } finally {
      setGuardandoPedido(false)
    }
  }

  // Ver detalle de un pedido
  const verDetalle = async (pedidoId: string) => {
    try {
      const response = await fetch(`/api/pedidos/${pedidoId}`)
      const data = await response.json()

      if (data.success) {
        setPedidoSeleccionado(data.data)
        setMostrarDialogDetalle(true)
      } else {
        toast.error('Error al cargar el pedido')
      }
    } catch (error) {
      toast.error('Error al cargar el pedido')
    }
  }

  // Cambiar estado de un pedido
  const cambiarEstado = async (pedidoId: string, nuevoEstado: EstadoPedido) => {
    try {
      const response = await fetch(`/api/pedidos/${pedidoId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: nuevoEstado })
      })

      const data = await response.json()

      if (data.success) {
        toast.success('Estado actualizado')
        cargarPedidos()
        if (pedidoSeleccionado?.id === pedidoId) {
          setPedidoSeleccionado(data.data)
        }
      } else {
        toast.error(data.error || 'Error al actualizar estado')
      }
    } catch (error) {
      toast.error('Error al actualizar estado')
    }
  }

  // Eliminar pedido
  const eliminarPedido = async (pedidoId: string) => {
    if (!confirm('¿Está seguro de eliminar este pedido?')) {
      return
    }

    try {
      const response = await fetch(`/api/pedidos/${pedidoId}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        toast.success('Pedido eliminado')
        cargarPedidos()
        setMostrarDialogDetalle(false)
      } else {
        toast.error(data.error || 'Error al eliminar pedido')
      }
    } catch (error) {
      toast.error('Error al eliminar pedido')
    }
  }

  // Exportar a PDF usando impresión del navegador
  const exportarPDF = (pedido: PedidoConDetalles) => {
    // Crear una ventana nueva con el contenido del pedido
    const ventanaImpresion = window.open('', '_blank')

    if (!ventanaImpresion) {
      toast.error('No se pudo abrir la ventana de impresión. Verifique el bloqueador de ventanas emergentes.')
      return
    }

    const contenidoHTML = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Pedido ${pedido.numero_pedido}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 20px;
            margin: 0;
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 2px solid #333;
            padding-bottom: 20px;
          }
          .header h1 {
            margin: 0;
            font-size: 28px;
          }
          .header p {
            margin: 5px 0;
            color: #666;
          }
          .info-section {
            margin-bottom: 20px;
          }
          .info-section h2 {
            font-size: 18px;
            margin-bottom: 10px;
            color: #333;
          }
          .info-row {
            display: flex;
            margin-bottom: 5px;
          }
          .info-label {
            font-weight: bold;
            width: 150px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
            table-layout: auto;
          }
          th, td {
            border: 1px solid #ddd;
            padding: 10px 12px;
            text-align: left;
            vertical-align: top;
          }
          th {
            background-color: #f5f5f5;
            font-weight: bold;
            font-size: 13px;
          }
          td {
            font-size: 12px;
          }
          .producto-col {
            width: 35%;
            min-width: 200px;
          }
          .cantidad-col {
            width: 8%;
            text-align: center;
          }
          .precio-col {
            width: 12%;
            text-align: right;
          }
          .stock-col {
            width: 10%;
            text-align: center;
          }
          .total-row {
            font-weight: bold;
            background-color: #f9f9f9;
            font-size: 14px;
          }
          .footer {
            margin-top: 40px;
            text-align: center;
            color: #666;
            font-size: 12px;
            page-break-inside: avoid;
          }
          @media print {
            body {
              padding: 15px;
            }
            table {
              page-break-inside: auto;
            }
            tr {
              page-break-inside: avoid;
              page-break-after: auto;
            }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>PEDIDO ${pedido.numero_pedido}</h1>
          <p>Fecha: ${new Date(pedido.fecha_pedido).toLocaleDateString('es-AR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })}</p>
          <p>Estado: ${pedido.estado.toUpperCase()}</p>
        </div>

        <div class="info-section">
          <h2>Información del Cliente</h2>
          <div class="info-row">
            <span class="info-label">Nombre:</span>
            <span>${pedido.cliente_nombre}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Teléfono:</span>
            <span>${pedido.cliente_telefono}</span>
          </div>
          ${pedido.notas ? `
          <div class="info-row">
            <span class="info-label">Notas:</span>
            <span>${pedido.notas}</span>
          </div>
          ` : ''}
        </div>

        <div class="info-section">
          <h2>Detalle del Pedido</h2>
          <table>
            <thead>
              <tr>
                <th class="producto-col">Producto</th>
                <th class="cantidad-col">Cantidad</th>
                <th class="precio-col">Precio Unit.</th>
                <th class="stock-col">Stock GLASS</th>
                <th class="stock-col">Disp. Fábrica</th>
                <th class="precio-col">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${pedido.detalles.map(detalle => `
                <tr>
                  <td class="producto-col">
                    <strong>Código: ${detalle.producto.codigo || ''}</strong><br>
                    ${detalle.producto.pieza_descripcion && detalle.producto.pieza_descripcion !== 'null' ? `<small><strong>Pieza:</strong> ${detalle.producto.pieza_descripcion}</small><br>` : ''}
                    ${detalle.producto.codigo_fabrica && detalle.producto.codigo_fabrica !== 'null' ? `<small><strong>Cód. Fábrica:</strong> ${detalle.producto.codigo_fabrica}</small><br>` : ''}
                    <small>${detalle.producto.marca || ''} ${detalle.producto.modelo || ''} - ${detalle.producto.año || ''}</small>
                    ${detalle.producto.vehiculo_descripcion && detalle.producto.vehiculo_descripcion !== 'null' ? `<br><small>${detalle.producto.vehiculo_descripcion}</small>` : ''}
                    ${detalle.notas && detalle.notas !== 'null' ? `<br><small><em>${detalle.notas}</em></small>` : ''}
                  </td>
                  <td class="cantidad-col">${detalle.cantidad || 0}</td>
                  <td class="precio-col">$${Number(detalle.precio_unitario || 0).toFixed(2)}</td>
                  <td class="stock-col">${detalle.stock_glass || 0}</td>
                  <td class="stock-col">${detalle.disponible_fabrica || 0}</td>
                  <td class="precio-col">$${Number(detalle.subtotal || 0).toFixed(2)}</td>
                </tr>
              `).join('')}
              <tr class="total-row">
                <td colspan="5" style="text-align: right; padding-right: 20px;">TOTAL:</td>
                <td class="precio-col">$${Number(pedido.total || 0).toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="footer">
          <p>LCDP - Exclusivos | Sistema de Gestión de Pedidos</p>
          <p>Documento generado el ${new Date().toLocaleDateString('es-AR')} a las ${new Date().toLocaleTimeString('es-AR')}</p>
        </div>

        <script>
          window.onload = function() {
            window.print();
          }
        </script>
      </body>
      </html>
    `

    ventanaImpresion.document.write(contenidoHTML)
    ventanaImpresion.document.close()

    toast.success('Abriendo vista de impresión/PDF...')
  }

  const getBadgeEstado = (estado: EstadoPedido) => {
    const estilos = {
      borrador: 'bg-gray-500',
      enviado: 'bg-blue-500',
      confirmado: 'bg-green-500',
      cancelado: 'bg-red-500'
    }

    const textos = {
      borrador: 'Borrador',
      enviado: 'Enviado',
      confirmado: 'Confirmado',
      cancelado: 'Cancelado'
    }

    return <Badge className={estilos[estado]}>{textos[estado]}</Badge>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Sistema de Pedidos</h1>
          <p className="text-muted-foreground">Gestión de pedidos a proveedores y fábricas</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="nuevo">
            <ShoppingCart className="h-4 w-4 mr-2" />
            Nuevo Pedido
          </TabsTrigger>
          <TabsTrigger value="historial">
            <Package className="h-4 w-4 mr-2" />
            Historial
          </TabsTrigger>
        </TabsList>

        <TabsContent value="nuevo" className="space-y-6">
          {/* Información del Cliente */}
          <Card>
            <CardHeader>
              <CardTitle>Información del Cliente</CardTitle>
              <CardDescription>Datos del proveedor o fábrica</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="cliente-nombre">Nombre Completo *</Label>
                  <Input
                    id="cliente-nombre"
                    placeholder="Ej: Proveedor XYZ S.A."
                    value={clienteNombre}
                    onChange={(e) => setClienteNombre(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cliente-telefono">Teléfono *</Label>
                  <Input
                    id="cliente-telefono"
                    placeholder="Ej: +54 9 11 1234-5678"
                    value={clienteTelefono}
                    onChange={(e) => setClienteTelefono(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="notas-pedido">Notas</Label>
                <Textarea
                  id="notas-pedido"
                  placeholder="Notas adicionales del pedido..."
                  value={notasPedido}
                  onChange={(e) => setNotasPedido(e.target.value)}
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          {/* Líneas del Pedido */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Líneas del Pedido</CardTitle>
                  <CardDescription>
                    {lineas.length}/14 líneas agregadas
                  </CardDescription>
                </div>
                <Button
                  onClick={() => setMostrarDialogBusqueda(true)}
                  disabled={lineas.length >= 14}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Agregar Producto
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {lineas.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No hay productos en el pedido</p>
                  <p className="text-sm mt-2">Haga clic en "Agregar Producto" para comenzar</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {lineas.map((linea, index) => (
                    <Card key={index} className="border-2">
                      <CardContent className="pt-6">
                        <div className="space-y-4">
                          {/* Información del Producto */}
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-semibold">{linea.producto?.codigo}</p>
                              <p className="text-sm text-muted-foreground">
                                {linea.producto?.marca} {linea.producto?.modelo} - {linea.producto?.año}
                              </p>
                              {linea.producto?.vehiculo_descripcion && (
                                <p className="text-xs text-muted-foreground">
                                  {linea.producto.vehiculo_descripcion}
                                </p>
                              )}
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => eliminarLinea(index)}
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          </div>

                          {/* Campos editables */}
                          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                            <div className="space-y-2">
                              <Label>Cantidad *</Label>
                              <Input
                                type="number"
                                min="1"
                                value={linea.cantidad}
                                onChange={(e) => actualizarLinea(index, 'cantidad', parseInt(e.target.value) || 0)}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Precio Unit.</Label>
                              <Input
                                type="number"
                                min="0"
                                step="0.01"
                                value={linea.precio_unitario}
                                onChange={(e) => actualizarLinea(index, 'precio_unitario', parseFloat(e.target.value) || 0)}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Stock GLASS</Label>
                              <Input
                                type="number"
                                min="0"
                                value={linea.stock_glass}
                                onChange={(e) => actualizarLinea(index, 'stock_glass', parseInt(e.target.value) || 0)}
                                className="bg-blue-50 dark:bg-blue-950/30"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Disp. Fábrica</Label>
                              <Input
                                type="number"
                                min="0"
                                value={linea.disponible_fabrica}
                                onChange={(e) => actualizarLinea(index, 'disponible_fabrica', parseInt(e.target.value) || 0)}
                                className="bg-green-50 dark:bg-green-950/30"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Subtotal</Label>
                              <Input
                                value={`$${(linea.cantidad * linea.precio_unitario).toFixed(2)}`}
                                disabled
                                className="font-semibold"
                              />
                            </div>
                          </div>

                          {/* Notas de la línea */}
                          <div className="space-y-2">
                            <Label>Notas</Label>
                            <Input
                              placeholder="Notas adicionales de esta línea..."
                              value={linea.notas || ''}
                              onChange={(e) => actualizarLinea(index, 'notas', e.target.value)}
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {/* Totales */}
              {lineas.length > 0 && (
                <div className="mt-6 pt-6 border-t">
                  <div className="flex justify-end items-center gap-4">
                    <span className="text-xl font-semibold">Total:</span>
                    <span className="text-3xl font-bold text-primary">
                      ${calcularTotal().toFixed(2)}
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Acciones */}
          <div className="flex gap-4 justify-end">
            <Button
              variant="outline"
              onClick={() => {
                if (confirm('¿Está seguro de limpiar el formulario?')) {
                  setClienteNombre('')
                  setClienteTelefono('')
                  setNotasPedido('')
                  setLineas([])
                }
              }}
            >
              Limpiar
            </Button>
            <Button
              onClick={guardarPedido}
              disabled={lineas.length === 0 || guardandoPedido}
              size="lg"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              {guardandoPedido ? 'Guardando...' : 'Guardar Pedido'}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="historial" className="space-y-6">
          {/* Filtros */}
          <Card>
            <CardHeader>
              <CardTitle>Filtros</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4">
                <div className="space-y-2">
                  <Label>Estado</Label>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                    value={filtroEstado}
                    onChange={(e) => setFiltroEstado(e.target.value as any)}
                  >
                    <option value="">Todos</option>
                    <option value="borrador">Borrador</option>
                    <option value="enviado">Enviado</option>
                    <option value="confirmado">Confirmado</option>
                    <option value="cancelado">Cancelado</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Lista de Pedidos */}
          <Card>
            <CardHeader>
              <CardTitle>Pedidos Registrados</CardTitle>
            </CardHeader>
            <CardContent>
              {cargandoPedidos ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Cargando...</p>
                </div>
              ) : pedidos.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No hay pedidos registrados</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Número</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pedidos.map((pedido) => (
                      <TableRow key={pedido.id}>
                        <TableCell className="font-medium">{pedido.numero_pedido}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{pedido.cliente_nombre}</p>
                            <p className="text-sm text-muted-foreground">{pedido.cliente_telefono}</p>
                          </div>
                        </TableCell>
                        <TableCell>{new Date(pedido.fecha_pedido).toLocaleDateString()}</TableCell>
                        <TableCell>{getBadgeEstado(pedido.estado)}</TableCell>
                        <TableCell className="font-semibold">${Number(pedido.total || 0).toFixed(2)}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => verDetalle(pedido.id)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog de Búsqueda de Productos */}
      <Dialog open={mostrarDialogBusqueda} onOpenChange={setMostrarDialogBusqueda}>
        <DialogContent className="max-h-[80vh] overflow-y-auto" style={{ maxWidth: '1000px' }}>
          <DialogHeader>
            <DialogTitle>Buscar Producto</DialogTitle>
            <DialogDescription>
              Busque por código de vidrio o modelo de vehículo
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Ej: FD001 o Fiesta 2015"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && buscarProductos()}
              />
              <Button onClick={buscarProductos} disabled={buscando}>
                <Search className="h-4 w-4 mr-2" />
                {buscando ? 'Buscando...' : 'Buscar'}
              </Button>
            </div>

            {productos.length > 0 && (
              <div className="space-y-6">
                <p className="text-sm text-muted-foreground">
                  {productos.length} productos encontrados
                </p>
                <div className="space-y-6 max-h-[500px] overflow-y-auto">
                  {/* Agrupar productos por pieza */}
                  {Object.entries(
                    productos.reduce((grupos, producto) => {
                      const pieza = producto.pieza_descripcion || 'Sin especificar'
                      if (!grupos[pieza]) {
                        grupos[pieza] = []
                      }
                      grupos[pieza].push(producto)
                      return grupos
                    }, {} as Record<string, typeof productos>)
                  ).map(([pieza, productosGrupo]) => (
                    <div key={pieza} className="space-y-2">
                      {/* Encabezado del grupo */}
                      <div className="sticky top-0 bg-background z-10 pb-2">
                        <div className="flex items-center gap-2 border-b-2 border-primary pb-2">
                          <Package className="h-5 w-5 text-primary" />
                          <h4 className="font-bold text-primary text-lg">{pieza}</h4>
                          <Badge variant="secondary" className="ml-auto">
                            {productosGrupo.length} {productosGrupo.length === 1 ? 'opción' : 'opciones'}
                          </Badge>
                        </div>
                      </div>

                      {/* Tabla de productos */}
                      <div className="border rounded-lg overflow-hidden">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-muted/50">
                              <TableHead className="w-[120px]">Código</TableHead>
                              <TableHead className="min-w-[200px]">Vehículo</TableHead>
                              <TableHead className="w-[100px] text-center">Calidad</TableHead>
                              <TableHead className="w-[120px] text-right">Precio</TableHead>
                              <TableHead className="w-[130px]">Cód. Fábrica</TableHead>
                              <TableHead className="w-[80px] text-center">Acción</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {productosGrupo.map((producto) => (
                              <TableRow
                                key={producto.id}
                                className="hover:bg-accent cursor-pointer transition-colors"
                                onClick={() => agregarProducto(producto)}
                              >
                                <TableCell className="font-semibold">
                                  {producto.codigo}
                                </TableCell>
                                <TableCell>
                                  <div className="space-y-0.5">
                                    <p className="font-medium">
                                      {producto.marca} {producto.modelo}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                      {producto.año}
                                    </p>
                                    {producto.vehiculo_descripcion && (
                                      <p className="text-xs text-muted-foreground">
                                        {producto.vehiculo_descripcion}
                                      </p>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell className="text-center">
                                  <Badge variant="outline">
                                    {producto.calidad}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right font-semibold">
                                  ${Number(producto.precio_costo || 0).toFixed(2)}
                                </TableCell>
                                <TableCell>
                                  <span className="text-sm text-muted-foreground">
                                    {producto.codigo_fabrica || '-'}
                                  </span>
                                </TableCell>
                                <TableCell className="text-center">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      agregarProducto(producto)
                                    }}
                                  >
                                    <Plus className="h-4 w-4" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de Detalle de Pedido */}
      <Dialog open={mostrarDialogDetalle} onOpenChange={setMostrarDialogDetalle}>
        <DialogContent className="max-h-[85vh] overflow-y-auto" style={{ maxWidth: '1200px' }}>
          {pedidoSeleccionado && (
            <>
              <DialogHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <DialogTitle>Pedido {pedidoSeleccionado.numero_pedido}</DialogTitle>
                    <DialogDescription>
                      Creado el {new Date(pedidoSeleccionado.fecha_pedido).toLocaleDateString()}
                    </DialogDescription>
                  </div>
                  {getBadgeEstado(pedidoSeleccionado.estado)}
                </div>
              </DialogHeader>

              <div className="space-y-6">
                {/* Información del Cliente */}
                <div>
                  <h3 className="font-semibold mb-2">Cliente</h3>
                  <p>{pedidoSeleccionado.cliente_nombre}</p>
                  <p className="text-sm text-muted-foreground">{pedidoSeleccionado.cliente_telefono}</p>
                  {pedidoSeleccionado.notas && (
                    <p className="text-sm text-muted-foreground mt-2">
                      <strong>Notas:</strong> {pedidoSeleccionado.notas}
                    </p>
                  )}
                </div>

                {/* Detalles del Pedido */}
                <div>
                  <h3 className="font-semibold mb-2">Detalles</h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Producto</TableHead>
                        <TableHead>Cant.</TableHead>
                        <TableHead>Precio</TableHead>
                        <TableHead>Stock GLASS</TableHead>
                        <TableHead>Disp. Fábrica</TableHead>
                        <TableHead>Subtotal</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pedidoSeleccionado.detalles.map((detalle) => (
                        <TableRow key={detalle.id}>
                          <TableCell>
                            <div className="space-y-1">
                              <p className="font-semibold">Código: {detalle.producto.codigo}</p>
                              {detalle.producto.pieza_descripcion && (
                                <p className="text-xs">
                                  <span className="font-medium">Pieza:</span> {detalle.producto.pieza_descripcion}
                                </p>
                              )}
                              {detalle.producto.codigo_fabrica && (
                                <p className="text-xs">
                                  <span className="font-medium">Cód. Fábrica:</span> {detalle.producto.codigo_fabrica}
                                </p>
                              )}
                              <p className="text-xs text-muted-foreground">
                                {detalle.producto.marca} {detalle.producto.modelo} - {detalle.producto.año}
                              </p>
                              {detalle.producto.vehiculo_descripcion && (
                                <p className="text-xs text-muted-foreground">{detalle.producto.vehiculo_descripcion}</p>
                              )}
                              {detalle.notas && (
                                <p className="text-xs italic text-muted-foreground">{detalle.notas}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{detalle.cantidad}</TableCell>
                          <TableCell>${Number(detalle.precio_unitario || 0).toFixed(2)}</TableCell>
                          <TableCell>{detalle.stock_glass}</TableCell>
                          <TableCell>{detalle.disponible_fabrica}</TableCell>
                          <TableCell className="font-semibold">${Number(detalle.subtotal || 0).toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>

                  <div className="mt-4 flex justify-end">
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground">Total</p>
                      <p className="text-2xl font-bold">${Number(pedidoSeleccionado.total || 0).toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              </div>

              <DialogFooter className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => exportarPDF(pedidoSeleccionado)}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Exportar PDF
                </Button>

                {pedidoSeleccionado.estado === 'borrador' && (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => cambiarEstado(pedidoSeleccionado.id, 'enviado')}
                    >
                      Marcar como Enviado
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => eliminarPedido(pedidoSeleccionado.id)}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Eliminar
                    </Button>
                  </>
                )}

                {pedidoSeleccionado.estado === 'enviado' && (
                  <Button
                    onClick={() => cambiarEstado(pedidoSeleccionado.id, 'confirmado')}
                  >
                    Marcar como Confirmado
                  </Button>
                )}

                {pedidoSeleccionado.estado !== 'cancelado' && pedidoSeleccionado.estado !== 'borrador' && (
                  <Button
                    variant="destructive"
                    onClick={() => cambiarEstado(pedidoSeleccionado.id, 'cancelado')}
                  >
                    Cancelar Pedido
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
