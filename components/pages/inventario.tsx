"use client"

import { useState, useMemo, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Package, Eye, ShoppingCart, AlertTriangle, CheckCircle, Grid3X3, List, Settings, Store, Warehouse, Edit2, Check, X, FilterX, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react"
import { ModalOperacionesStock } from "@/components/stock/modal-operaciones-stock"
import { Almacen, ProductoConStock } from "@/lib/types/stock"
import { toast } from "sonner"


interface InventarioProps {
  currentView: "local" | "almacen"
  searchQuery: string
}

export function Inventario({ currentView, searchQuery }: InventarioProps) {
  const [selectedTipo, setSelectedTipo] = useState<string>("todos")
  const [selectedFabrica, setSelectedFabrica] = useState<string>("todos")
  const [selectedCalidad, setSelectedCalidad] = useState<string>("todos")
  const [selectedParabrisas, setSelectedParabrisas] = useState<ProductoConStock | null>(null)
  const [viewMode, setViewMode] = useState<"cards" | "table">("table")
  const [productos, setProductos] = useState<ProductoConStock[]>([])
  const [almacenes, setAlmacenes] = useState<Almacen[]>([])
  const [cargando, setCargando] = useState(true)
  const [tiposDisponibles, setTiposDisponibles] = useState<string[]>([])
  const [fabricasDisponibles, setFabricasDisponibles] = useState<string[]>([])
  const [calidadesDisponibles, setCalidadesDisponibles] = useState<number[]>([])
  const [modalStockOpen, setModalStockOpen] = useState(false)
  const [productoSeleccionadoStock, setProductoSeleccionadoStock] = useState<ProductoConStock | null>(null)
  const [editandoPrecio, setEditandoPrecio] = useState<string | null>(null)
  const [nuevoPrecio, setNuevoPrecio] = useState<string>("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [sortField, setSortField] = useState<'tipo_pieza' | 'codigo_fabrica' | 'calidad' | 'ubicacion_fisica' | null>(null)
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  const [ocultarSinStock, setOcultarSinStock] = useState(false)

  // Cargar filtros disponibles al montar el componente
  useEffect(() => {
    cargarFiltros()
  }, [])

  // Resetear página cuando cambian los filtros o búsqueda
  useEffect(() => {
    setPage(1)
  }, [searchQuery, selectedTipo, selectedFabrica, selectedCalidad, currentView, sortField, sortOrder])

  // Cargar datos cuando cambia la página o los filtros
  useEffect(() => {
    cargarDatos()
  }, [page, searchQuery, selectedTipo, selectedFabrica, selectedCalidad, currentView, sortField, sortOrder])

  const cargarFiltros = async () => {
    try {
      const response = await fetch('/api/productos/filtros')
      const result = await response.json()

      if (result.success) {
        setTiposDisponibles(result.data.tipos)
        setFabricasDisponibles(result.data.fabricas)
        setCalidadesDisponibles(result.data.calidades)
      }
    } catch (error) {
      console.error('Error al cargar filtros:', error)
    }
  }

  const cargarDatos = async () => {
    setCargando(true)
    try {
      // Construir URL con parámetros de búsqueda
      const params = new URLSearchParams({
        incluir_stock: 'true',
        page: page.toString(),
        limit: '50'
      })

      // Agregar búsqueda si existe
      if (searchQuery) {
        params.append('q', searchQuery)
      }

      // Agregar filtro de tipo si no es "todos"
      if (selectedTipo !== 'todos') {
        params.append('tipo_pieza', selectedTipo)
      }

      // Agregar filtro de fábrica si no es "todos"
      if (selectedFabrica !== 'todos') {
        params.append('codigo_fabrica', selectedFabrica)
      }

      // Agregar filtro de calidad si no es "todos"
      if (selectedCalidad !== 'todos') {
        params.append('calidad', selectedCalidad)
      }

      // Agregar ordenamiento si está definido
      if (sortField) {
        params.append('sort_by', sortField)
        params.append('sort_order', sortOrder)
      }

      // Cargar productos con stock y paginación
      const productosResponse = await fetch(`/api/productos?${params.toString()}`)
      const productosResult = await productosResponse.json()

      // Cargar almacenes
      const almacenesResponse = await fetch('/api/almacenes')
      const almacenesResult = await almacenesResponse.json()

      if (productosResult.success) {
        setProductos(productosResult.data)
        if (productosResult.pagination) {
          setTotalPages(productosResult.pagination.totalPages)
          setTotal(productosResult.pagination.total)
        }
      }

      if (almacenesResult.success) {
        setAlmacenes(almacenesResult.data)
      }
    } catch (error) {
      console.error('Error al cargar datos:', error)
      toast.error('Error al cargar los datos')
    } finally {
      setCargando(false)
    }
  }

  const handleSort = (field: 'tipo_pieza' | 'codigo_fabrica' | 'calidad' | 'ubicacion_fisica') => {
    if (sortField === field) {
      if (sortOrder === 'asc') {
        // Segunda vez: cambiar a DESC
        setSortOrder('desc')
      } else {
        // Tercera vez: volver a ordenamiento por defecto
        setSortField(null)
        setSortOrder('asc')
      }
    } else {
      // Primera vez: ordenar ASC por este campo
      setSortField(field)
      setSortOrder('asc')
    }
  }

  const limpiarOrdenamiento = () => {
    setSortField(null)
    setSortOrder('asc')
  }

  const getSortIcon = (field: 'tipo_pieza' | 'codigo_fabrica' | 'calidad' | 'ubicacion_fisica') => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-4 w-4 ml-1 opacity-50" />
    }
    return sortOrder === 'asc' ?
      <ArrowUp className="h-4 w-4 ml-1 text-primary" /> :
      <ArrowDown className="h-4 w-4 ml-1 text-primary" />
  }

  // Helper para normalizar datos del sistema DOS y nuevos
  const getNormalizedProduct = (item: any) => {
    return {
      ...item,
      marca: item.marca || item.vehiculo_descripcion || 'Sin marca',
      modelo: item.modelo || item.pieza_descripcion || 'Sin modelo',
      año: item.año || '-',
      tipo: item.tipo || item.tipo_pieza || 'general',
      vehiculo: item.vehiculo || 'otro',
      calidad: item.calidad || 7,
      precio: item.precio || parseFloat(item.precio_costo) || 0,
      descripcion: item.descripcion || item.pieza_descripcion || '',
      especificaciones: item.especificaciones || {
        espesor: '-',
        dimensiones: '-',
        instalacion: 'Estándar',
        certificaciones: []
      }
    }
  }

  const filteredParabrisas = useMemo(() => {
    // Filtrar por stock si el checkbox está activado
    if (ocultarSinStock) {
      return productos.filter((item) => {
        let hasStock = false
        if (currentView === "almacen") {
          const stockDeposito = item.stock_por_almacen?.find(s => s.almacen_tipo === 'deposito')
          hasStock = (stockDeposito?.cantidad || 0) > 0
        } else {
          const stockLocal = item.stock_por_almacen?.find(s => s.almacen_tipo === 'local')
          hasStock = (stockLocal?.cantidad || 0) > 0
        }
        return hasStock
      })
    }
    // Mostrar todos los productos si el checkbox está desactivado
    return productos
  }, [productos, currentView, ocultarSinStock])

  const getStockStatus = (item: ProductoConStock) => {
    let stock = 0
    if (currentView === "almacen") {
      const stockDeposito = item.stock_por_almacen.find(s => s.almacen_tipo === 'deposito')
      stock = stockDeposito?.cantidad || 0
    } else {
      const stockLocal = item.stock_por_almacen.find(s => s.almacen_tipo === 'local')
      stock = stockLocal?.cantidad || 0
    }

    if (stock === 0) return { status: "sin-stock", color: "destructive", icon: AlertTriangle }
    if (stock <= 2) return { status: "stock-bajo", color: "secondary", icon: AlertTriangle }
    return { status: "stock-ok", color: "default", icon: CheckCircle }
  }

  const getStockParaVista = (item: ProductoConStock) => {
    if (currentView === "almacen") {
      const stockDeposito = item.stock_por_almacen.find(s => s.almacen_tipo === 'deposito')
      return stockDeposito?.cantidad || 0
    } else {
      const stockLocal = item.stock_por_almacen.find(s => s.almacen_tipo === 'local')
      return stockLocal?.cantidad || 0
    }
  }

  const handleAbrirModalStock = (producto: ProductoConStock) => {
    setProductoSeleccionadoStock(producto)
    setModalStockOpen(true)
  }

  const handleOperacionExitosa = () => {
    cargarDatos() // Recargar datos después de una operación exitosa
  }

  const iniciarEdicionPrecio = (producto: ProductoConStock) => {
    setEditandoPrecio(producto.id)
    setNuevoPrecio(producto.precio.toString())
  }

  const cancelarEdicionPrecio = () => {
    setEditandoPrecio(null)
    setNuevoPrecio("")
  }

  const guardarPrecio = async (productoId: string) => {
    const precio = parseFloat(nuevoPrecio)
    if (isNaN(precio) || precio <= 0) {
      toast.error("El precio debe ser un número válido mayor a 0")
      return
    }

    try {
      const response = await fetch(`/api/productos/${productoId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ precio }),
      })

      const result = await response.json()

      if (result.success) {
        toast.success("Precio actualizado correctamente")
        setEditandoPrecio(null)
        setNuevoPrecio("")
        cargarDatos() // Recargar datos para reflejar el cambio
      } else {
        toast.error(result.error || "Error al actualizar el precio")
      }
    } catch (error) {
      console.error('Error al actualizar precio:', error)
      toast.error('Error al actualizar el precio')
    }
  }

  const limpiarFiltros = () => {
    setSelectedTipo("todos")
    setSelectedFabrica("todos")
    setSelectedCalidad("todos")
  }

  const getCalidadBadge = (calidad: number) => {
    if (calidad >= 9) return { label: "Premium", color: "default" }
    if (calidad >= 7) return { label: "Estándar", color: "secondary" }
    return { label: "Básico", color: "outline" }
  }

  const getContextConfig = () => {
    if (currentView === "local") {
      return {
        title: "Local de Venta",
        subtitle: "Stock disponible para venta inmediata",
        icon: Store,
        badgeClass: "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200 border-amber-200 dark:border-amber-800",
        headerClass: "bg-gradient-to-r from-amber-50/80 to-orange-50/80 dark:from-amber-950/20 dark:to-orange-950/20 border-amber-200 dark:border-amber-700",
        accentColor: "amber"
      }
    } else {
      return {
        title: "Almacén Central",
        subtitle: "Catálogo completo del depósito principal",
        icon: Warehouse,
        badgeClass: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 border-blue-200",
        headerClass: "bg-gradient-to-r from-blue-50 to-sky-50 dark:from-blue-950/30 dark:to-sky-950/30 border-blue-200 dark:border-blue-800",
        accentColor: "blue"
      }
    }
  }

  const contextConfig = getContextConfig()
  const ContextIcon = contextConfig.icon

  return (
    <div
      className={`space-y-6 min-h-screen ${
        currentView === "local"
          ? "bg-gradient-to-br from-amber-50/20 to-orange-50/20 dark:from-amber-950/5 dark:to-orange-950/5"
          : "bg-gradient-to-br from-blue-50/30 to-sky-50/30 dark:from-blue-950/10 dark:to-sky-950/10"
      }`}
    >
      {/* Header mejorado con contexto visual */}
      <div className={`p-6 rounded-lg border ${contextConfig.headerClass}`}>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-start gap-4">
            <div className={`p-3 rounded-lg ${contextConfig.badgeClass}`}>
              <ContextIcon className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-foreground">
                  Inventario
                </h1>
                <Badge
                  variant="secondary"
                  className={`text-sm font-semibold ${contextConfig.badgeClass} border`}
                >
                  <ContextIcon className="h-3 w-3 mr-1" />
                  {contextConfig.title}
                </Badge>
              </div>
              <p className="text-muted-foreground">
                {contextConfig.subtitle}
              </p>
              <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                <span>📦 {filteredParabrisas.length} productos mostrados</span>
                {filteredParabrisas.length > 0 && (
                  <span>
                    📊 Stock total: {filteredParabrisas.reduce((acc, item) => acc + getStockParaVista(item), 0)} unidades
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <div className="flex border rounded-md">
              <Button
                variant={viewMode === "cards" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("cards")}
                className="rounded-r-none"
              >
                <Grid3X3 className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "table" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("table")}
                className="rounded-l-none"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
            <Select value={selectedTipo} onValueChange={setSelectedTipo}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos los tipos</SelectItem>
                {tiposDisponibles.map(tipo => (
                  <SelectItem key={tipo} value={tipo}>
                    Tipo {tipo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedFabrica} onValueChange={setSelectedFabrica}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Fábrica" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todas las fábricas</SelectItem>
                {fabricasDisponibles.map(fabrica => (
                  <SelectItem key={fabrica} value={fabrica}>
                    Fábrica {fabrica}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedCalidad} onValueChange={setSelectedCalidad}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Calidad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todas las calidades</SelectItem>
                {calidadesDisponibles.map(calidad => (
                  <SelectItem key={calidad} value={calidad.toString()}>
                    Calidad {calidad}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {(selectedTipo !== "todos" || selectedFabrica !== "todos" || selectedCalidad !== "todos") && (
              <Button
                variant="outline"
                size="sm"
                onClick={limpiarFiltros}
                className="h-10"
              >
                <FilterX className="h-4 w-4 mr-2" />
                Limpiar filtros
              </Button>
            )}

            {sortField && (
              <Button
                variant="outline"
                size="sm"
                onClick={limpiarOrdenamiento}
                className="h-10 bg-primary/5 border-primary/20 hover:bg-primary/10"
              >
                <ArrowUpDown className="h-4 w-4 mr-2" />
                Restablecer orden
              </Button>
            )}

            <div className="flex items-center gap-2">
              <Checkbox
                id="ocultar-sin-stock-inventario"
                checked={ocultarSinStock}
                onCheckedChange={(checked) => setOcultarSinStock(checked as boolean)}
              />
              <label
                htmlFor="ocultar-sin-stock-inventario"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
              >
                Ocultar sin stock
              </label>
            </div>
          </div>
        </div>
      </div>

      {viewMode === "cards" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredParabrisas.map((item) => {
            const normalized = getNormalizedProduct(item)
            const stockStatus = getStockStatus(item)
            const calidadBadge = getCalidadBadge(normalized.calidad)
            const stock = getStockParaVista(item)
            const StatusIcon = stockStatus.icon

            return (
              <Card
                key={item.id}
                className={`hover:shadow-md transition-all duration-200 border-t-4 ${
                  currentView === "local"
                    ? "border-t-amber-500 hover:border-t-amber-600 hover:shadow-amber-100/50"
                    : "border-t-blue-500 hover:border-t-blue-600 hover:shadow-blue-100"
                }`}
              >
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="text-lg">
                        {normalized.marca}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">{normalized.modelo}</p>
                      <p className="text-xs text-muted-foreground font-mono">{item.codigo}</p>
                    </div>
                    <Badge variant={calidadBadge.color as any}>{calidadBadge.label}</Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm capitalize">{normalized.tipo}</span>
                    </div>
                    <Badge variant="outline" className="capitalize">
                      {normalized.vehiculo}
                    </Badge>
                  </div>

                  {/* Badge prominente del contexto actual */}
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <ContextIcon className="h-4 w-4" />
                      <Badge
                        variant={stock > 0 ? "default" : "destructive"}
                        className={`${
                          stock > 0
                            ? currentView === "local"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200"
                              : "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                            : ""
                        }`}
                      >
                        <StatusIcon className="h-3 w-3 mr-1" />
                        {contextConfig.title}: {stock} unidades
                      </Badge>
                    </div>
                    <span className="font-semibold text-primary">${normalized.precio.toLocaleString("es-AR")}</span>
                  </div>

                  <div className="flex gap-2">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 bg-transparent"
                          onClick={() => setSelectedParabrisas(item)}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          Ver detalles
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl">
                        <DialogHeader>
                          <DialogTitle>
                            {selectedParabrisas && getNormalizedProduct(selectedParabrisas).marca} - Código: {selectedParabrisas?.codigo}
                          </DialogTitle>
                        </DialogHeader>
                        {selectedParabrisas && (() => {
                          const normalizedDetail = getNormalizedProduct(selectedParabrisas)
                          return (
                            <div className="space-y-4">
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <h4 className="font-semibold mb-2">Información General</h4>
                                  <div className="space-y-2 text-sm">
                                    <p>
                                      <strong>Código:</strong> {selectedParabrisas.codigo}
                                    </p>
                                    <p>
                                      <strong>Descripción:</strong> {normalizedDetail.modelo}
                                    </p>
                                    <p>
                                      <strong>Tipo:</strong> {normalizedDetail.tipo}
                                    </p>
                                    {selectedParabrisas.codigo_fabrica && (
                                      <p>
                                        <strong>Fábrica:</strong> <Badge variant="outline">{selectedParabrisas.codigo_fabrica}</Badge>
                                      </p>
                                    )}
                                    {(selectedParabrisas.calidad !== null && selectedParabrisas.calidad !== undefined) && (
                                      <p>
                                        <strong>Calidad:</strong> <Badge variant="outline">{selectedParabrisas.calidad}</Badge>
                                      </p>
                                    )}
                                    <p>
                                      <strong>Precio:</strong> ${normalizedDetail.precio.toLocaleString("es-AR")}
                                    </p>
                                    {selectedParabrisas.ubicacion_fisica && (
                                      <p>
                                        <strong>Ubicación:</strong> {selectedParabrisas.ubicacion_fisica}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <div>
                                  <h4 className="font-semibold mb-2">Stock Disponible</h4>
                                  <div className="space-y-2 text-sm">
                                    {selectedParabrisas.stock_por_almacen?.map((stock: any) => (
                                      <p key={stock.almacen_id}>
                                        <strong>{stock.almacen_nombre}:</strong> {stock.cantidad} unidades
                                        {stock.cantidad <= stock.stock_minimo && (
                                          <Badge variant="destructive" className="ml-2 text-xs">
                                            Stock bajo
                                          </Badge>
                                        )}
                                      </p>
                                    )) || <p>No hay información de stock</p>}
                                  </div>
                                </div>
                              </div>

                              {normalizedDetail.especificaciones && (
                                <div>
                                  <h4 className="font-semibold mb-2">Especificaciones Técnicas</h4>
                                  <div className="grid grid-cols-2 gap-4 text-sm">
                                    <p>
                                      <strong>Espesor:</strong> {normalizedDetail.especificaciones.espesor}
                                    </p>
                                    <p>
                                      <strong>Dimensiones:</strong> {normalizedDetail.especificaciones.dimensiones}
                                    </p>
                                    <p>
                                      <strong>Instalación:</strong> {normalizedDetail.especificaciones.instalacion}
                                    </p>
                                    {normalizedDetail.especificaciones.certificaciones?.length > 0 && (
                                      <div>
                                        <strong>Certificaciones:</strong>
                                        <div className="flex gap-1 mt-1">
                                          {normalizedDetail.especificaciones.certificaciones.map((cert: string) => (
                                            <Badge key={cert} variant="outline" className="text-xs">
                                              {cert}
                                            </Badge>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}

                              <div>
                                <h4 className="font-semibold mb-2">Descripción</h4>
                                <p className="text-sm text-muted-foreground">{normalizedDetail.descripcion}</p>
                              </div>
                            </div>
                          )
                        })()}
                      </DialogContent>
                    </Dialog>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleAbrirModalStock(item)}
                      className={`flex-1 ${
                        currentView === "local"
                          ? "bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950 dark:hover:bg-amber-900 dark:text-amber-300"
                          : "bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950 dark:hover:bg-blue-900 dark:text-blue-300"
                      }`}
                    >
                      <Settings className="h-4 w-4 mr-2" />
                      Ajustar stock
                    </Button>

                    {currentView === "local" && stock === 0 && (
                      <Button size="sm" className="flex-1">
                        <ShoppingCart className="h-4 w-4 mr-2" />
                        Solicitar
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card
          className={`border-l-4 ${
            currentView === "local" ? "border-l-amber-500" : "border-l-blue-500"
          }`}
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead>Código</TableHead>
                <TableHead
                  className="cursor-pointer hover:bg-muted/50 select-none"
                  onClick={() => handleSort('tipo_pieza')}
                >
                  <div className="flex items-center">
                    Tipo
                    {getSortIcon('tipo_pieza')}
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer hover:bg-muted/50 select-none"
                  onClick={() => handleSort('codigo_fabrica')}
                >
                  <div className="flex items-center">
                    Fábrica
                    {getSortIcon('codigo_fabrica')}
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer hover:bg-muted/50 select-none"
                  onClick={() => handleSort('calidad')}
                >
                  <div className="flex items-center">
                    Calidad
                    {getSortIcon('calidad')}
                  </div>
                </TableHead>
                <TableHead>Stock</TableHead>
                <TableHead
                  className="cursor-pointer hover:bg-muted/50 select-none"
                  onClick={() => handleSort('ubicacion_fisica')}
                >
                  <div className="flex items-center">
                    Ubicación
                    {getSortIcon('ubicacion_fisica')}
                  </div>
                </TableHead>
                <TableHead>Precio</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredParabrisas.map((item) => {
                const normalized = getNormalizedProduct(item)
                const stockStatus = getStockStatus(item)
                const calidadBadge = getCalidadBadge(normalized.calidad)
                const stock = getStockParaVista(item)
                const StatusIcon = stockStatus.icon

                return (
                  <TableRow key={item.id} className="hover:bg-muted/50">
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {normalized.marca}
                        </div>
                        <div className="text-sm text-muted-foreground">{normalized.modelo}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <code className="text-xs bg-muted px-2 py-1 rounded">{item.codigo}</code>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {normalized.tipo}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {item.codigo_fabrica || '-'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {item.calidad !== null && item.calidad !== undefined ? item.calidad : '-'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <ContextIcon className="h-4 w-4" />
                          <Badge
                            variant={stock > 0 ? "default" : "destructive"}
                            className={`${
                              stock > 0
                                ? currentView === "local"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200"
                                  : "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                                : ""
                            }`}
                          >
                            <StatusIcon className="h-3 w-3 mr-1" />
                            {stock} total
                          </Badge>
                        </div>
                        {item.stock_reservado && item.stock_reservado > 0 && (
                          <div className="text-xs text-muted-foreground pl-6">
                            <span className="text-orange-600 dark:text-orange-400">
                              {item.stock_reservado} reservado
                            </span>
                            {" · "}
                            <span className="text-green-600 dark:text-green-400 font-medium">
                              {stock - (item.stock_reservado || 0)} disponible
                            </span>
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {(item as any).ubicacion_fisica ? (
                        <Badge variant="outline" className="font-mono">
                          {(item as any).ubicacion_fisica}
                        </Badge>
                      ) : (
                        <span className="text-sm text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {editandoPrecio === item.id ? (
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            value={nuevoPrecio}
                            onChange={(e) => setNuevoPrecio(e.target.value)}
                            className="w-24 h-8"
                            step="0.01"
                            min="0"
                            autoFocus
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => guardarPrecio(item.id)}
                            className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={cancelarEdicionPrecio}
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">${normalized.precio.toLocaleString("es-AR")}</span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => iniciarEdicionPrecio(item)}
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                          >
                            <Edit2 className="h-3 w-3" />
                          </Button>
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="outline" size="sm" onClick={() => setSelectedParabrisas(item)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>
                                {selectedParabrisas && getNormalizedProduct(selectedParabrisas).marca} - Código: {selectedParabrisas?.codigo}
                              </DialogTitle>
                            </DialogHeader>
                            {selectedParabrisas && (() => {
                              const normalizedDetail = getNormalizedProduct(selectedParabrisas)
                              return (
                                <div className="space-y-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <h4 className="font-semibold mb-2">Información General</h4>
                                      <div className="space-y-2 text-sm">
                                        <p>
                                          <strong>Código:</strong> {selectedParabrisas.codigo}
                                        </p>
                                        <p>
                                          <strong>Descripción:</strong> {normalizedDetail.modelo}
                                        </p>
                                        <p>
                                          <strong>Tipo:</strong> {normalizedDetail.tipo}
                                        </p>
                                        {selectedParabrisas.codigo_fabrica && (
                                          <p>
                                            <strong>Fábrica:</strong> <Badge variant="outline">{selectedParabrisas.codigo_fabrica}</Badge>
                                          </p>
                                        )}
                                        {(selectedParabrisas.calidad !== null && selectedParabrisas.calidad !== undefined) && (
                                          <p>
                                            <strong>Calidad:</strong> <Badge variant="outline">{selectedParabrisas.calidad}</Badge>
                                          </p>
                                        )}
                                        <p>
                                          <strong>Precio:</strong> ${normalizedDetail.precio.toLocaleString("es-AR")}
                                        </p>
                                        {selectedParabrisas.ubicacion_fisica && (
                                          <p>
                                            <strong>Ubicación:</strong> {selectedParabrisas.ubicacion_fisica}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                    <div>
                                      <h4 className="font-semibold mb-2">Stock Disponible</h4>
                                      <div className="space-y-2 text-sm">
                                        {selectedParabrisas.stock_por_almacen?.map((stock: any) => (
                                          <p key={stock.almacen_id}>
                                            <strong>{stock.almacen_nombre}:</strong> {stock.cantidad} unidades
                                            {stock.cantidad <= stock.stock_minimo && (
                                              <Badge variant="destructive" className="ml-2 text-xs">
                                                Stock bajo
                                              </Badge>
                                            )}
                                          </p>
                                        )) || <p>No hay información de stock</p>}
                                      </div>
                                    </div>
                                  </div>

                                  {normalizedDetail.especificaciones && (
                                    <div>
                                      <h4 className="font-semibold mb-2">Especificaciones Técnicas</h4>
                                      <div className="grid grid-cols-2 gap-4 text-sm">
                                        <p>
                                          <strong>Espesor:</strong> {normalizedDetail.especificaciones.espesor}
                                        </p>
                                        <p>
                                          <strong>Dimensiones:</strong> {normalizedDetail.especificaciones.dimensiones}
                                        </p>
                                        <p>
                                          <strong>Instalación:</strong> {normalizedDetail.especificaciones.instalacion}
                                        </p>
                                        {normalizedDetail.especificaciones.certificaciones?.length > 0 && (
                                          <div>
                                            <strong>Certificaciones:</strong>
                                            <div className="flex gap-1 mt-1">
                                              {normalizedDetail.especificaciones.certificaciones.map((cert: string) => (
                                                <Badge key={cert} variant="outline" className="text-xs">
                                                  {cert}
                                                </Badge>
                                              ))}
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  )}

                                  <div>
                                    <h4 className="font-semibold mb-2">Descripción</h4>
                                    <p className="text-sm text-muted-foreground">{normalizedDetail.descripcion}</p>
                                  </div>
                                </div>
                              )
                            })()}
                          </DialogContent>
                        </Dialog>

                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleAbrirModalStock(item)}
                          className={`${
                            currentView === "local"
                              ? "bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200"
                              : "bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
                          }`}
                        >
                          <Settings className="h-4 w-4" />
                        </Button>

                        {currentView === "local" && stock === 0 && (
                          <Button size="sm">
                            <ShoppingCart className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      {filteredParabrisas.length === 0 && !cargando && (
        <div className="text-center py-12">
          <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-foreground mb-2">No se encontraron productos</h3>
          <p className="text-muted-foreground">
            {currentView === "local"
              ? "No hay productos disponibles en el local con los filtros seleccionados"
              : "No hay productos en el almacén que coincidan con tu búsqueda"}
          </p>
        </div>
      )}

      {cargando && (
        <div className="text-center py-12">
          <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4 animate-pulse" />
          <h3 className="text-lg font-semibold text-foreground mb-2">Cargando productos...</h3>
        </div>
      )}

      {/* Paginación */}
      {!cargando && totalPages > 1 && (
        <div className="flex justify-center items-center gap-4 py-6">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(page - 1)}
            disabled={page === 1}
          >
            Anterior
          </Button>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              Página {page} de {totalPages}
            </span>
            <span className="text-xs text-muted-foreground">
              ({total} productos en total)
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(page + 1)}
            disabled={page === totalPages}
          >
            Siguiente
          </Button>
        </div>
      )}

      {/* Modal de operaciones de stock */}
      <ModalOperacionesStock
        isOpen={modalStockOpen}
        onClose={() => setModalStockOpen(false)}
        producto={productoSeleccionadoStock}
        almacenes={almacenes}
        onOperacionExitosa={handleOperacionExitosa}
      />
    </div>
  )
}
