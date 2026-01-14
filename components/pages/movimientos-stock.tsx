"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  ArrowUpCircle,
  ArrowDownCircle,
  ArrowRightLeft,
  Settings,
  Filter,
  Calendar,
  Package,
  FileText,
  RefreshCw
} from "lucide-react"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { toast } from "sonner"
import { MovimientoStockConDetalles, Almacen, Producto } from "@/lib/types/stock"

export function MovimientosStock() {
  const [movimientos, setMovimientos] = useState<MovimientoStockConDetalles[]>([])
  const [productos, setProductos] = useState<Producto[]>([])
  const [almacenes, setAlmacenes] = useState<Almacen[]>([])
  const [cargando, setCargando] = useState(true)
  const [cargandoFiltros, setCargandoFiltros] = useState(false)

  // Filtros
  const [filtroProducto, setFiltroProducto] = useState("todos")
  const [filtroAlmacen, setFiltroAlmacen] = useState("todos")
  const [filtroTipo, setFiltroTipo] = useState("todos")
  const [filtroFechaDesde, setFiltroFechaDesde] = useState("")
  const [filtroFechaHasta, setFiltroFechaHasta] = useState("")
  const [filtroReferencia, setFiltroReferencia] = useState("")
  const [filtroUsuario, setFiltroUsuario] = useState("")

  // Paginación
  const [pagina, setPagina] = useState(1)
  const [limite] = useState(50)

  useEffect(() => {
    cargarDatosIniciales()
  }, [])

  useEffect(() => {
    cargarMovimientos()
  }, [
    filtroProducto,
    filtroAlmacen,
    filtroTipo,
    filtroFechaDesde,
    filtroFechaHasta,
    filtroReferencia,
    filtroUsuario,
    pagina
  ])

  const cargarDatosIniciales = async () => {
    setCargando(true)
    try {
      // Cargar productos y almacenes para los filtros
      const [productosResponse, almacenesResponse] = await Promise.all([
        fetch('/api/productos'),
        fetch('/api/almacenes')
      ])

      const productosResult = await productosResponse.json()
      const almacenesResult = await almacenesResponse.json()

      if (productosResult.success) {
        setProductos(productosResult.data)
      }

      if (almacenesResult.success) {
        setAlmacenes(almacenesResult.data)
      }

    } catch (error) {
      console.error('Error al cargar datos iniciales:', error)
      toast.error('Error al cargar los datos')
    } finally {
      setCargando(false)
    }
  }

  const cargarMovimientos = async () => {
    setCargandoFiltros(true)
    try {
      const params = new URLSearchParams()

      if (filtroProducto && filtroProducto !== 'todos') params.append('producto_id', filtroProducto)
      if (filtroAlmacen && filtroAlmacen !== 'todos') params.append('almacen_id', filtroAlmacen)
      if (filtroTipo && filtroTipo !== 'todos') params.append('tipo', filtroTipo)
      if (filtroFechaDesde) params.append('fecha_desde', filtroFechaDesde)
      if (filtroFechaHasta) params.append('fecha_hasta', filtroFechaHasta)
      if (filtroReferencia) params.append('referencia', filtroReferencia)
      if (filtroUsuario) params.append('usuario', filtroUsuario)

      params.append('limit', limite.toString())
      params.append('offset', ((pagina - 1) * limite).toString())

      const response = await fetch(`/api/movimientos?${params.toString()}`)
      const result = await response.json()

      if (result.success) {
        setMovimientos(result.data)
      } else {
        toast.error('Error al cargar movimientos')
      }

    } catch (error) {
      console.error('Error al cargar movimientos:', error)
      toast.error('Error al cargar movimientos')
    } finally {
      setCargandoFiltros(false)
    }
  }

  const limpiarFiltros = () => {
    setFiltroProducto("todos")
    setFiltroAlmacen("todos")
    setFiltroTipo("todos")
    setFiltroFechaDesde("")
    setFiltroFechaHasta("")
    setFiltroReferencia("")
    setFiltroUsuario("")
    setPagina(1)
  }

  const getIconoTipoMovimiento = (tipo: string) => {
    switch (tipo) {
      case 'ingreso':
        return <ArrowUpCircle className="h-4 w-4 text-green-600" />
      case 'egreso':
        return <ArrowDownCircle className="h-4 w-4 text-red-600" />
      case 'transferencia':
        return <ArrowRightLeft className="h-4 w-4 text-blue-600" />
      case 'ajuste':
        return <Settings className="h-4 w-4 text-yellow-600" />
      default:
        return <Package className="h-4 w-4" />
    }
  }

  const getBadgeTipoMovimiento = (tipo: string) => {
    switch (tipo) {
      case 'ingreso':
        return { variant: "default" as const, className: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" }
      case 'egreso':
        return { variant: "destructive" as const, className: "" }
      case 'transferencia':
        return { variant: "secondary" as const, className: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" }
      case 'ajuste':
        return { variant: "outline" as const, className: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200" }
      default:
        return { variant: "outline" as const, className: "" }
    }
  }

  const formatearCantidad = (cantidad: number, tipo: string) => {
    const signo = tipo === 'egreso' ? '-' : '+'
    return `${signo}${cantidad}`
  }

  if (cargando) {
    return (
      <div className="text-center py-12">
        <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4 animate-pulse" />
        <h3 className="text-lg font-semibold text-foreground mb-2">Cargando movimientos...</h3>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Movimientos de Stock</h1>
          <p className="text-muted-foreground">
            Historial completo de operaciones de inventario
          </p>
        </div>

        <Button
          onClick={cargarMovimientos}
          disabled={cargandoFiltros}
          variant="outline"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${cargandoFiltros ? 'animate-spin' : ''}`} />
          Actualizar
        </Button>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="filtro-producto">Producto</Label>
              <Select value={filtroProducto} onValueChange={setFiltroProducto}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos los productos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos los productos</SelectItem>
                  {productos.map((producto) => (
                    <SelectItem key={producto.id} value={producto.id}>
                      {producto.marca} {producto.modelo} ({producto.codigo})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="filtro-almacen">Almacén</Label>
              <Select value={filtroAlmacen} onValueChange={setFiltroAlmacen}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos los almacenes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos los almacenes</SelectItem>
                  {almacenes.map((almacen) => (
                    <SelectItem key={almacen.id} value={almacen.id}>
                      {almacen.nombre} ({almacen.tipo})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="filtro-tipo">Tipo de Movimiento</Label>
              <Select value={filtroTipo} onValueChange={setFiltroTipo}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos los tipos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos los tipos</SelectItem>
                  <SelectItem value="ingreso">Ingreso</SelectItem>
                  <SelectItem value="egreso">Egreso</SelectItem>
                  <SelectItem value="transferencia">Transferencia</SelectItem>
                  <SelectItem value="ajuste">Ajuste</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="filtro-referencia">Referencia</Label>
              <Input
                id="filtro-referencia"
                value={filtroReferencia}
                onChange={(e) => setFiltroReferencia(e.target.value)}
                placeholder="Buscar por referencia..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="filtro-fecha-desde">Fecha Desde</Label>
              <Input
                id="filtro-fecha-desde"
                type="date"
                value={filtroFechaDesde}
                onChange={(e) => setFiltroFechaDesde(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="filtro-fecha-hasta">Fecha Hasta</Label>
              <Input
                id="filtro-fecha-hasta"
                type="date"
                value={filtroFechaHasta}
                onChange={(e) => setFiltroFechaHasta(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="filtro-usuario">Usuario</Label>
              <Input
                id="filtro-usuario"
                value={filtroUsuario}
                onChange={(e) => setFiltroUsuario(e.target.value)}
                placeholder="Buscar por usuario..."
              />
            </div>

            <div className="flex items-end">
              <Button
                onClick={limpiarFiltros}
                variant="outline"
                className="w-full"
              >
                Limpiar filtros
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabla de movimientos */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Producto</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Cantidad</TableHead>
              <TableHead>Origen</TableHead>
              <TableHead>Destino</TableHead>
              <TableHead>Referencia</TableHead>
              <TableHead>Usuario</TableHead>
              <TableHead>Motivo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {cargandoFiltros ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-6">
                  <div className="flex items-center justify-center">
                    <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                    Cargando movimientos...
                  </div>
                </TableCell>
              </TableRow>
            ) : movimientos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-6">
                  <div className="flex flex-col items-center">
                    <FileText className="h-8 w-8 text-muted-foreground mb-2" />
                    <p className="text-muted-foreground">No se encontraron movimientos</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              movimientos.map((movimiento) => {
                const badgeProps = getBadgeTipoMovimiento(movimiento.tipo_movimiento)
                return (
                  <TableRow key={movimiento.id} className="hover:bg-muted/50">
                    <TableCell className="font-mono text-sm">
                      {format(new Date(movimiento.fecha), 'dd/MM/yyyy HH:mm', { locale: es })}
                    </TableCell>

                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {movimiento.producto.marca} {movimiento.producto.modelo}
                        </div>
                        <div className="text-xs text-muted-foreground font-mono">
                          {movimiento.producto.codigo}
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getIconoTipoMovimiento(movimiento.tipo_movimiento)}
                        <Badge
                          variant={badgeProps.variant}
                          className={badgeProps.className}
                        >
                          {movimiento.tipo_movimiento}
                        </Badge>
                      </div>
                    </TableCell>

                    <TableCell className="font-semibold">
                      <span className={
                        movimiento.tipo_movimiento === 'egreso'
                          ? 'text-red-600'
                          : 'text-green-600'
                      }>
                        {formatearCantidad(movimiento.cantidad, movimiento.tipo_movimiento)}
                      </span>
                    </TableCell>

                    <TableCell>
                      {movimiento.almacen_origen ? (
                        <div>
                          <div className="font-medium">{movimiento.almacen_origen.nombre}</div>
                          <Badge variant="outline" className="text-xs">
                            {movimiento.almacen_origen.tipo}
                          </Badge>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>

                    <TableCell>
                      {movimiento.almacen_destino ? (
                        <div>
                          <div className="font-medium">{movimiento.almacen_destino.nombre}</div>
                          <Badge variant="outline" className="text-xs">
                            {movimiento.almacen_destino.tipo}
                          </Badge>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>

                    <TableCell>
                      {movimiento.referencia ? (
                        <code className="text-xs bg-muted px-2 py-1 rounded">
                          {movimiento.referencia}
                        </code>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>

                    <TableCell>
                      {movimiento.usuario || <span className="text-muted-foreground">-</span>}
                    </TableCell>

                    <TableCell className="max-w-[200px]">
                      {movimiento.motivo ? (
                        <span className="text-sm truncate" title={movimiento.motivo}>
                          {movimiento.motivo}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Paginación simple */}
      {movimientos.length === limite && (
        <div className="flex justify-center">
          <Button
            onClick={() => setPagina(prev => prev + 1)}
            disabled={cargandoFiltros}
            variant="outline"
          >
            Cargar más
          </Button>
        </div>
      )}
    </div>
  )
}
