"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Search,
  Filter,
  Package,
  ChevronDown,
  ChevronUp,
  ShoppingCart,
  Eye,
  MapPin,
  Warehouse,
  FilterX,
  Bookmark,
  CheckCircle,
} from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ProductoConStock, Almacen } from "@/lib/types/stock"
import { toast } from "sonner"

// Componente para cargar imagen del vehículo
function VehicleImage({
  vehiculoDescripcion,
  descripcion,
  onImageLoad
}: {
  vehiculoDescripcion: string
  descripcion: string
  onImageLoad?: (url: string) => void
}) {
  const [imageUrl, setImageUrl] = useState<string>('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadImage = async () => {
      try {
        const response = await fetch(`/api/vehiculo-imagen?vehiculo=${encodeURIComponent(vehiculoDescripcion)}`)
        const data = await response.json()

        if (data.success && data.imageUrl) {
          setImageUrl(data.imageUrl)
          onImageLoad?.(data.imageUrl)
        } else {
          // Fallback
          const cleanName = vehiculoDescripcion
            .replace(/\d{2}-\d{2}/g, '')
            .replace(/\d{4}/g, '')
            .trim()
          const fallbackUrl = `https://placehold.co/400x300/3b82f6/ffffff?text=${encodeURIComponent(cleanName)}`
          setImageUrl(fallbackUrl)
          onImageLoad?.(fallbackUrl)
        }
      } catch (error) {
        console.error('Error cargando imagen:', error)
        const cleanName = vehiculoDescripcion
          .replace(/\d{2}-\d{2}/g, '')
          .replace(/\d{4}/g, '')
          .trim()
        const fallbackUrl = `https://placehold.co/400x300/3b82f6/ffffff?text=${encodeURIComponent(cleanName)}`
        setImageUrl(fallbackUrl)
      } finally {
        setLoading(false)
      }
    }

    if (vehiculoDescripcion) {
      loadImage()
    }
  }, [vehiculoDescripcion, onImageLoad])

  if (loading) {
    return (
      <div className="w-48 h-32 flex-shrink-0 rounded-lg overflow-hidden border-2 border-muted bg-gradient-to-br from-muted/40 to-muted/20 flex items-center justify-center animate-pulse">
        <div className="flex flex-col items-center gap-2">
          <Package className="h-10 w-10 text-muted-foreground animate-bounce" />
          <div className="flex gap-1">
            <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }}></div>
            <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }}></div>
            <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }}></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-48 h-32 flex-shrink-0 rounded-lg overflow-hidden border-2 border-muted bg-muted/30">
      <img
        src={imageUrl}
        alt={descripcion}
        className="w-full h-full object-cover"
        onError={(e) => {
          // Si falla la carga, mostrar un placeholder
          const cleanName = vehiculoDescripcion
            .replace(/\d{2}-\d{2}/g, '')
            .replace(/\d{4}/g, '')
            .trim()
          e.currentTarget.src = `https://placehold.co/400x300/e2e8f0/64748b?text=${encodeURIComponent(cleanName)}`
        }}
      />
    </div>
  )
}

interface VentasFilters {
  busquedaGeneral: string
  tipo: string
  fabrica: string
  calidad: string
}

interface ProductoExpandido extends ProductoConStock {
  stock_total_disponible: number
  ubicaciones: Array<{
    nombre: string
    cantidad: number
  }>
}

interface VehiculoAgrupado {
  key: string
  marca: string
  modelo: string
  descripcion: string
  tipo: string
  variantes: ProductoExpandido[]
}


// Helper para normalizar datos del sistema DOS y nuevos
const getNormalizedProduct = (item: ProductoConStock) => {
  return {
    ...item,
    marca: item.marca || item.vehiculo_descripcion || 'Sin marca',
    modelo: item.modelo || item.pieza_descripcion || 'Sin modelo',
    tipo: item.tipo || item.tipo_pieza || 'general',
    precio: item.precio || (item.precio_costo ? parseFloat(item.precio_costo) : 0),
  }
}

interface VentasProps {
  onNavigateToReservas?: () => void
}

export function Ventas({ onNavigateToReservas }: VentasProps = {}) {
  const [filtros, setFiltros] = useState<VentasFilters>({
    busquedaGeneral: "",
    tipo: "",
    fabrica: "",
    calidad: "",
  })

  // Estado local para el input de búsqueda (para debounce)
  const [busquedaLocal, setBusquedaLocal] = useState("")

  const [productos, setProductos] = useState<ProductoConStock[]>([])
  const [vehiculosAgrupados, setVehiculosAgrupados] = useState<VehiculoAgrupado[]>([])
  const [almacenes, setAlmacenes] = useState<Almacen[]>([])
  const [cargando, setCargando] = useState(true)
  const [tiposDisponibles, setTiposDisponibles] = useState<string[]>([])
  const [fabricasDisponibles, setFabricasDisponibles] = useState<string[]>([])
  const [calidadesDisponibles, setCalidadesDisponibles] = useState<number[]>([])
  const [filtrosExpandidos, setFiltrosExpandidos] = useState(true)
  const [cantidades, setCantidades] = useState<Record<string, number>>({})
  const [procesando, setProcesando] = useState<Record<string, boolean>>({})
  const [detallesDialog, setDetallesDialog] = useState(false)
  const [productoDetalles, setProductoDetalles] = useState<ProductoConStock | null>(null)
  const [modelosExpandidos, setModelosExpandidos] = useState<Set<string>>(new Set())
  const [ocultarSinStock, setOcultarSinStock] = useState(true)

  // Estados para modal de reserva
  const [reservaDialog, setReservaDialog] = useState(false)
  const [productoParaReservar, setProductoParaReservar] = useState<ProductoExpandido | null>(null)
  const [datosReserva, setDatosReserva] = useState({
    cliente_nombre: '',
    cliente_telefono: '',
    cliente_email: '',
    cantidad: 1,
    notas: ''
  })
  const [guardandoReserva, setGuardandoReserva] = useState(false)

  // Estados para modal de confirmación post-reserva
  const [confirmacionDialog, setConfirmacionDialog] = useState(false)
  const [reservaCreada, setReservaCreada] = useState<any>(null)

  // Paginación
  const [page, setPage] = useState(1)
  const [totalProductos, setTotalProductos] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  // Traemos 200 productos para permitir agrupar varios vehículos completos
  // (cada vehículo puede tener ~20-50 piezas)
  const itemsPerPage = 200

  // Cargar filtros disponibles al montar el componente
  useEffect(() => {
    cargarFiltros()
  }, [])

  // Debounce para búsqueda general (espera 500ms después de que el usuario deja de escribir)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setFiltros(prev => ({
        ...prev,
        busquedaGeneral: busquedaLocal
      }))
    }, 500)

    return () => clearTimeout(timeoutId)
  }, [busquedaLocal])

  // Cargar datos desde la API
  useEffect(() => {
    cargarDatos()
  }, [filtros, page])

  // Resetear página cuando cambian los filtros
  useEffect(() => {
    setPage(1)
  }, [filtros.busquedaGeneral, filtros.tipo, filtros.fabrica, filtros.calidad])

  // Reprocesar productos cuando cambie el checkbox de stock
  useEffect(() => {
    if (productos.length > 0) {
      procesarYAgruparProductos(productos)
    }
  }, [ocultarSinStock])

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
        limit: itemsPerPage.toString(),
      })

      if (filtros.busquedaGeneral) {
        params.append('q', filtros.busquedaGeneral)
      }

      if (filtros.tipo) {
        params.append('tipo_pieza', filtros.tipo)
      }

      if (filtros.fabrica) {
        params.append('codigo_fabrica', filtros.fabrica)
      }

      if (filtros.calidad) {
        params.append('calidad', filtros.calidad)
      }

      // Cargar productos con stock
      const productosResponse = await fetch(`/api/productos?${params.toString()}`)
      const productosResult = await productosResponse.json()

      // Cargar almacenes
      const almacenesResponse = await fetch('/api/almacenes')
      const almacenesResult = await almacenesResponse.json()

      if (productosResult.success) {
        setProductos(productosResult.data)
        procesarYAgruparProductos(productosResult.data)

        // Actualizar información de paginación
        if (productosResult.pagination) {
          setTotalProductos(productosResult.pagination.total)
          setTotalPages(productosResult.pagination.totalPages)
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

  const procesarYAgruparProductos = (productos: ProductoConStock[]) => {
    // Agrupar productos por código único (eliminar duplicados)
    const productosPorCodigo = new Map<string, ProductoExpandido>()

    productos.forEach((producto) => {
      if (!productosPorCodigo.has(producto.codigo)) {
        // Calcular stock total y obtener todas las ubicaciones con stock
        const ubicacionesConStock = producto.stock_por_almacen
          ?.filter(stock => stock.cantidad > 0)
          .map(stock => ({
            nombre: stock.almacen_nombre,
            cantidad: stock.cantidad
          })) || []

        const stockTotal = ubicacionesConStock.reduce((sum, ub) => sum + ub.cantidad, 0)
        const stockReservado = producto.stock_reservado || 0
        const stockDisponible = Math.max(0, stockTotal - stockReservado)

        // Solo filtrar por stock si el checkbox está activado
        if (!ocultarSinStock || stockTotal > 0) {
          productosPorCodigo.set(producto.codigo, {
            ...producto,
            stock_total_disponible: stockDisponible,
            stock_reservado: stockReservado,
            ubicaciones: ubicacionesConStock
          })
        }
      }
    })

    // Agrupar por modelo completo del vehículo (vehiculo_descripcion)
    const grupos = new Map<string, VehiculoAgrupado>()

    Array.from(productosPorCodigo.values()).forEach((producto) => {
      // Usar vehiculo_descripcion como clave para agrupar (ej: "RENAULT SANDERO 1 08-14")
      const modeloCompleto = (producto as any).vehiculo_descripcion || `${producto.marca} ${producto.modelo}`
      const key = modeloCompleto

      if (!grupos.has(key)) {
        // Extraer marca del modelo completo (primera palabra)
        const marca = modeloCompleto.split(' ')[0] || 'Sin marca'

        grupos.set(key, {
          key,
          marca: marca,
          modelo: modeloCompleto,
          descripcion: modeloCompleto,
          tipo: producto.tipo || (producto as any).tipo_pieza || 'general',
          variantes: [],
        })
      }

      grupos.get(key)!.variantes.push(producto)
    })

    setVehiculosAgrupados(Array.from(grupos.values()))
  }

  const actualizarFiltro = (campo: keyof VentasFilters, valor: string) => {
    setFiltros((prev) => ({
      ...prev,
      [campo]: valor,
    }))
  }

  const limpiarFiltros = () => {
    setBusquedaLocal("")
    setFiltros({
      busquedaGeneral: "",
      tipo: "",
      fabrica: "",
      calidad: "",
    })
  }

  const limpiarFiltrosEspecificos = () => {
    setFiltros((prev) => ({
      ...prev,
      tipo: "",
      fabrica: "",
      calidad: "",
    }))
  }

  const toggleModelo = (modeloKey: string) => {
    setModelosExpandidos(prev => {
      const newSet = new Set(prev)
      if (newSet.has(modeloKey)) {
        newSet.delete(modeloKey)
      } else {
        newSet.add(modeloKey)
      }
      return newSet
    })
  }

  const expandirTodo = () => {
    const todosModelos = new Set(vehiculosAgrupados.map(v => v.key))
    setModelosExpandidos(todosModelos)
  }

  const colapsarTodo = () => {
    setModelosExpandidos(new Set())
  }

  const actualizarCantidad = (productoId: string, cantidad: number) => {
    setCantidades((prev) => ({
      ...prev,
      [productoId]: Math.max(0, cantidad),
    }))
  }

  const mostrarDetalles = (producto: ProductoConStock) => {
    setProductoDetalles(producto)
    setDetallesDialog(true)
  }

  const abrirModalReserva = (producto: ProductoExpandido) => {
    setProductoParaReservar(producto)
    setDatosReserva({
      cliente_nombre: '',
      cliente_telefono: '',
      cliente_email: '',
      cantidad: 1,
      notas: ''
    })
    setReservaDialog(true)
  }

  const cerrarModalReserva = () => {
    setReservaDialog(false)
    setProductoParaReservar(null)
  }

  const crearReserva = async () => {
    if (!productoParaReservar) return

    // Validaciones
    if (!datosReserva.cliente_nombre.trim()) {
      toast.error('El nombre del cliente es requerido')
      return
    }

    if (!datosReserva.cliente_telefono.trim()) {
      toast.error('El teléfono del cliente es requerido')
      return
    }

    if (datosReserva.cantidad <= 0) {
      toast.error('La cantidad debe ser mayor a 0')
      return
    }

    if (datosReserva.cantidad > productoParaReservar.stock_total_disponible) {
      toast.error(`Stock insuficiente. Disponible: ${productoParaReservar.stock_total_disponible} unidades`)
      return
    }

    setGuardandoReserva(true)

    try {
      const response = await fetch('/api/reservas', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          producto_id: productoParaReservar.id,
          almacen_id: productoParaReservar.ubicaciones[0]?.almacen_id || almacenes[0]?.id,
          cantidad: datosReserva.cantidad,
          cliente_nombre: datosReserva.cliente_nombre,
          cliente_telefono: datosReserva.cliente_telefono,
          cliente_email: datosReserva.cliente_email || undefined,
          vendedor: 'Sistema', // TODO: Cambiar por usuario actual
          notas: datosReserva.notas || undefined,
          horas_vigencia: 48
        })
      })

      const result = await response.json()

      if (result.success) {
        // Guardar info de la reserva creada
        setReservaCreada(result.data)

        // Cerrar modal de reserva y abrir modal de confirmación
        cerrarModalReserva()
        setConfirmacionDialog(true)
      } else {
        toast.error(result.message || 'Error al crear la reserva')
      }
    } catch (error) {
      console.error('Error al crear reserva:', error)
      toast.error('Error al crear la reserva')
    } finally {
      setGuardandoReserva(false)
    }
  }

  const manejarGuardar = async (producto: ProductoExpandido) => {
    const cantidad = cantidades[producto.id] || 0

    if (cantidad === 0) {
      toast.error("La cantidad debe ser mayor a 0")
      return
    }

    if (cantidad > producto.stock_total_disponible) {
      toast.error(`Stock insuficiente. Disponible: ${producto.stock_total_disponible} unidades`)
      return
    }

    setProcesando((prev) => ({ ...prev, [producto.id]: true }))

    try {
      // TODO: Implementar API de reservas
      // Por ahora simulamos la reserva
      await new Promise((resolve) => setTimeout(resolve, 1000))

      toast.success(`Se reservaron ${cantidad} unidades del producto ${producto.codigo}`)
      setCantidades((prev) => ({ ...prev, [producto.id]: 0 }))

      // Recargar datos para reflejar cambios
      cargarDatos()
    } catch (error) {
      console.error('Error al crear reserva:', error)
      toast.error('Error al procesar la solicitud')
    } finally {
      setProcesando((prev) => ({ ...prev, [producto.id]: false }))
    }
  }

  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between border-b border-border pb-6">
        <div>
          <h1 className="text-4xl font-bold text-foreground">Módulo de Ventas</h1>
          <p className="text-muted-foreground mt-2">Sistema de búsqueda y venta de productos</p>
        </div>
        <Badge variant="secondary" className="text-base px-4 py-2">
          {vehiculosAgrupados.length} productos encontrados
        </Badge>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-3 text-xl">
            <Search className="h-6 w-6 text-primary" />
            Búsqueda General
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Buscar por código, descripción, vehículo, pieza..."
                value={busquedaLocal}
                onChange={(e) => setBusquedaLocal(e.target.value)}
                className="h-12 text-base"
              />
            </div>
            <Button onClick={limpiarFiltros} variant="outline" className="h-12 px-6">
              Limpiar Filtros
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle
            className="flex items-center justify-between cursor-pointer"
            onClick={() => setFiltrosExpandidos(!filtrosExpandidos)}
          >
            <div className="flex items-center gap-3 text-xl">
              <Filter className="h-6 w-6 text-primary" />
              Filtros Específicos
            </div>
            {filtrosExpandidos ? (
              <ChevronUp className="h-5 w-5 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-5 w-5 text-muted-foreground" />
            )}
          </CardTitle>
        </CardHeader>
        {filtrosExpandidos && (
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">Tipo de Pieza</label>
                <Select value={filtros.tipo || "todos"} onValueChange={(value) => actualizarFiltro("tipo", value === "todos" ? "" : value)}>
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Seleccionar tipo" />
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
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">Fábrica</label>
                <Select value={filtros.fabrica || "todos"} onValueChange={(value) => actualizarFiltro("fabrica", value === "todos" ? "" : value)}>
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Seleccionar fábrica" />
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
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">Calidad</label>
                <Select value={filtros.calidad || "todos"} onValueChange={(value) => actualizarFiltro("calidad", value === "todos" ? "" : value)}>
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Seleccionar calidad" />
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
              </div>
            </div>

            {(filtros.tipo !== "" || filtros.fabrica !== "" || filtros.calidad !== "") && (
              <div className="mt-4 flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={limpiarFiltrosEspecificos}
                  className="h-10"
                >
                  <FilterX className="h-4 w-4 mr-2" />
                  Limpiar filtros
                </Button>
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {/* Checkbox para ocultar productos sin stock */}
      {!cargando && (
        <div className="flex items-center gap-2 px-1">
          <Checkbox
            id="ocultar-sin-stock-ventas"
            checked={ocultarSinStock}
            onCheckedChange={(checked) => setOcultarSinStock(checked as boolean)}
          />
          <label
            htmlFor="ocultar-sin-stock-ventas"
            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
          >
            Ocultar productos sin stock
          </label>
        </div>
      )}

      {/* Controles de Expand/Collapse */}
      {!cargando && vehiculosAgrupados.length > 0 && (
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={expandirTodo}>
            <ChevronDown className="h-4 w-4 mr-1" />
            Expandir todo
          </Button>
          <Button variant="outline" size="sm" onClick={colapsarTodo}>
            <ChevronUp className="h-4 w-4 mr-1" />
            Colapsar todo
          </Button>
        </div>
      )}

      <div className="space-y-6">
        {cargando ? (
          <Card className="shadow-sm">
            <CardContent className="flex items-center justify-center py-16">
              <div className="text-center">
                <Package className="h-16 w-16 text-muted-foreground mx-auto mb-6 animate-pulse" />
                <h3 className="text-xl font-semibold mb-3">Cargando productos...</h3>
              </div>
            </CardContent>
          </Card>
        ) : vehiculosAgrupados.length === 0 ? (
          <Card className="shadow-sm">
            <CardContent className="flex items-center justify-center py-16">
              <div className="text-center">
                <Package className="h-16 w-16 text-muted-foreground mx-auto mb-6" />
                <h3 className="text-xl font-semibold mb-3">No se encontraron productos</h3>
                <p className="text-muted-foreground text-lg">Intenta ajustar los filtros de búsqueda</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          vehiculosAgrupados.map((grupo) => {
            const primeraVariante = grupo.variantes[0]
            const normalized = primeraVariante ? getNormalizedProduct(primeraVariante) : null
            const estaExpandido = modelosExpandidos.has(grupo.key)

            return (
              <Card key={grupo.key} className="overflow-hidden shadow-sm">
                {/* Header clickeable */}
                <CardHeader
                  className="cursor-pointer hover:bg-muted/50 transition-colors p-4"
                  onClick={() => toggleModelo(grupo.key)}
                >
                  <div className="flex gap-4 items-center">
                    {/* Icono de expansión */}
                    <div className="flex-shrink-0">
                      {estaExpandido ? (
                        <ChevronDown className="h-5 w-5 text-primary" />
                      ) : (
                        <ChevronUp className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>

                    {/* Imagen del vehículo */}
                    {primeraVariante?.vehiculo_descripcion && (
                      <VehicleImage
                        vehiculoDescripcion={primeraVariante.vehiculo_descripcion}
                        descripcion={grupo.descripcion}
                      />
                    )}

                    {/* Título y descripción */}
                    <div className="flex-1">
                      <h2 className="text-lg font-bold text-foreground mb-1 uppercase tracking-wide">
                        {grupo.descripcion}
                      </h2>
                      <p className="text-sm text-muted-foreground">
                        {grupo.variantes.length} pieza{grupo.variantes.length !== 1 ? "s" : ""} disponible{grupo.variantes.length !== 1 ? "s" : ""}
                      </p>
                    </div>

                    {/* Badge con cantidad */}
                    <Badge variant="secondary" className="text-sm px-3 py-1">
                      {grupo.variantes.length}
                    </Badge>
                  </div>
                </CardHeader>

                {/* Tabla de productos (solo si está expandido) */}
                {estaExpandido && (
                  <CardContent className="pt-0 px-4 pb-4">
                    <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b-2 border-foreground">
                        <th className="text-left font-bold text-sm uppercase tracking-wide py-2">Código</th>
                        <th className="text-center font-bold text-sm uppercase tracking-wide py-2">Fábrica</th>
                        <th className="text-left font-bold text-sm uppercase tracking-wide py-2">Pieza</th>
                        <th className="text-center font-bold text-sm uppercase tracking-wide py-2">Calidad</th>
                        <th className="text-center font-bold text-sm uppercase tracking-wide py-2">Precio</th>
                        <th className="text-center font-bold text-sm uppercase tracking-wide py-2">Stock</th>
                        <th className="text-center font-bold text-sm uppercase tracking-wide py-2">Ubicación</th>
                        <th className="text-center font-bold text-sm uppercase tracking-wide py-2">Cantidad</th>
                        <th className="text-center font-bold text-sm uppercase tracking-wide py-2">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {grupo.variantes.map((producto) => {
                        const normalized = getNormalizedProduct(producto)
                        return (
                          <tr
                            key={producto.id}
                            className="border-b border-muted-foreground/20 hover:bg-muted/30"
                          >
                            <td className="py-3">
                              <code className="text-xs bg-muted px-2 py-1 rounded">{producto.codigo}</code>
                            </td>
                            <td className="text-center py-3">
                              <Badge variant="outline" className="text-xs">
                                {(producto as any).codigo_fabrica || '-'}
                              </Badge>
                            </td>
                            <td className="py-3">
                              <div className="text-sm font-medium">
                                {(() => {
                                  const tipoPieza = (producto as any).tipo_pieza || normalized.modelo
                                  const piezaDesc = (producto as any).pieza_descripcion
                                  const codigoPieza = (producto as any).codigo_pieza

                                  // Concatenar con guion si hay descripción o código de pieza
                                  if (piezaDesc && piezaDesc !== tipoPieza) {
                                    return `${tipoPieza} - ${piezaDesc}`
                                  } else if (codigoPieza) {
                                    return `${tipoPieza} - ${codigoPieza}`
                                  }
                                  return tipoPieza
                                })()}
                              </div>
                            </td>
                            <td className="text-center py-3">
                              <Badge variant="outline" className="text-xs">
                                {producto.calidad !== null && producto.calidad !== undefined ? producto.calidad : '-'}
                              </Badge>
                            </td>
                            <td className="text-center py-3">
                              <div className="text-base font-bold">
                                ${normalized.precio ? normalized.precio.toLocaleString('es-AR') : 'N/A'}
                              </div>
                            </td>
                            <td className="text-center py-3">
                              <div className="flex flex-col items-center gap-1">
                                <Badge variant={producto.stock_total_disponible > 5 ? "default" : "secondary"}>
                                  {producto.stock_total_disponible} disponible
                                </Badge>
                                {producto.stock_reservado && producto.stock_reservado > 0 && (
                                  <span className="text-xs text-orange-600 dark:text-orange-400">
                                    {producto.stock_reservado} reservado
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="text-center py-3">
                              <div className="text-xs">
                                {producto.ubicaciones.length === 1 ? (
                                  <span className="font-medium">{producto.ubicaciones[0].nombre} ({producto.ubicaciones[0].cantidad})</span>
                                ) : (
                                  <div className="flex flex-col gap-0.5">
                                    {producto.ubicaciones.map((ub, idx) => (
                                      <span key={idx} className="text-muted-foreground">
                                        {ub.nombre} ({ub.cantidad})
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="text-center py-3">
                              <Input
                                type="number"
                                min="0"
                                max={producto.stock_total_disponible}
                                value={cantidades[producto.id] || 0}
                                onChange={(e) => actualizarCantidad(producto.id, parseInt(e.target.value) || 0)}
                                className="w-20 h-8 text-center text-sm mx-auto"
                                disabled={procesando[producto.id]}
                              />
                            </td>
                            <td className="text-center py-3">
                              <div className="flex items-center justify-center gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 px-3"
                                  onClick={() => mostrarDetalles(producto)}
                                >
                                  <Eye className="h-3 w-3" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="default"
                                  className="h-8 px-4 bg-blue-600 hover:bg-blue-700"
                                  onClick={() => abrirModalReserva(producto)}
                                >
                                  <Bookmark className="h-3 w-3 mr-1" />
                                  Reservar
                                </Button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                    </div>
                  </CardContent>
                )}
              </Card>
            )
          })
        )}
      </div>

      {/* Controles de Paginación */}
      {!cargando && vehiculosAgrupados.length > 0 && totalPages > 1 && (
        <Card className="shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                Mostrando página {page} de {totalPages} ({totalProductos} productos en total)
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(1)}
                  disabled={page === 1}
                >
                  Primera
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                >
                  Anterior
                </Button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum
                    if (totalPages <= 5) {
                      pageNum = i + 1
                    } else if (page <= 3) {
                      pageNum = i + 1
                    } else if (page >= totalPages - 2) {
                      pageNum = totalPages - 4 + i
                    } else {
                      pageNum = page - 2 + i
                    }

                    return (
                      <Button
                        key={pageNum}
                        variant={page === pageNum ? "default" : "outline"}
                        size="sm"
                        onClick={() => setPage(pageNum)}
                        className="w-10"
                      >
                        {pageNum}
                      </Button>
                    )
                  })}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(page + 1)}
                  disabled={page === totalPages}
                >
                  Siguiente
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(totalPages)}
                  disabled={page === totalPages}
                >
                  Última
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Modal de Detalles del Producto */}
      <Dialog open={detallesDialog} onOpenChange={setDetallesDialog}>
        <DialogContent className="sm:max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Eye className="h-5 w-5" />
              Detalles del Producto
            </DialogTitle>
          </DialogHeader>

          {productoDetalles && (() => {
            const normalized = getNormalizedProduct(productoDetalles)
            return (
              <div className="space-y-6">
                {/* Código del Producto */}
                <div className="text-center">
                  <Badge variant="outline" className="text-lg px-4 py-2 font-mono">
                    {productoDetalles.codigo}
                  </Badge>
                </div>

                {/* Información General */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Información General</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Marca / Vehículo</p>
                      <p className="font-semibold">{normalized.marca}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Modelo / Pieza</p>
                      <p className="font-semibold">{normalized.modelo}</p>
                    </div>
                    {productoDetalles.tipo_pieza && (
                      <div>
                        <p className="text-sm text-muted-foreground">Tipo de Pieza</p>
                        <p className="font-semibold">{productoDetalles.tipo_pieza}</p>
                      </div>
                    )}
                    {productoDetalles.codigo_pieza && (
                      <div>
                        <p className="text-sm text-muted-foreground">Código Pieza</p>
                        <p className="font-mono text-sm">{productoDetalles.codigo_pieza}</p>
                      </div>
                    )}
                    {productoDetalles.codigo_fabrica && (
                      <div>
                        <p className="text-sm text-muted-foreground">Fábrica</p>
                        <Badge variant="outline">{productoDetalles.codigo_fabrica}</Badge>
                      </div>
                    )}
                    {(productoDetalles.calidad !== null && productoDetalles.calidad !== undefined) && (
                      <div>
                        <p className="text-sm text-muted-foreground">Calidad</p>
                        <Badge variant="outline">{productoDetalles.calidad}</Badge>
                      </div>
                    )}
                    {productoDetalles.ubicacion_fisica && (
                      <div>
                        <p className="text-sm text-muted-foreground">Ubicación Física</p>
                        <p className="font-semibold flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {productoDetalles.ubicacion_fisica}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Precio */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Información de Precio</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center p-4 bg-primary/5 rounded-lg border">
                        <p className="text-sm text-muted-foreground mb-1">Precio</p>
                        <p className="text-2xl font-bold text-primary">
                          ${normalized.precio ? normalized.precio.toLocaleString('es-AR') : 'N/A'}
                        </p>
                      </div>
                      <div className="text-center p-4 bg-muted/50 rounded-lg border">
                        <p className="text-sm text-muted-foreground mb-1">Precio con IVA (21%)</p>
                        <p className="text-2xl font-bold">
                          ${normalized.precio ? Math.round(normalized.precio * 1.21).toLocaleString('es-AR') : 'N/A'}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Stock por Almacén */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Warehouse className="h-4 w-4" />
                      Stock Disponible por Almacén
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {productoDetalles.stock_por_almacen && productoDetalles.stock_por_almacen.length > 0 ? (
                        <>
                          <div className="grid grid-cols-1 gap-3">
                            {productoDetalles.stock_por_almacen.map((stock) => (
                              <div
                                key={stock.almacen_id}
                                className={`p-4 rounded-lg border-2 ${
                                  stock.almacen_tipo === 'deposito'
                                    ? 'bg-blue-50 border-blue-200 dark:bg-blue-950/30'
                                    : 'bg-amber-50 border-amber-200 dark:bg-amber-950/30'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <Warehouse className="h-4 w-4" />
                                    <div>
                                      <p className="font-semibold">{stock.almacen_nombre}</p>
                                      <p className="text-xs text-muted-foreground capitalize">
                                        {stock.almacen_tipo === 'deposito' ? 'Depósito' : 'Local'}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-2xl font-bold">{stock.cantidad}</p>
                                    <p className="text-xs text-muted-foreground">unidades</p>
                                    {stock.cantidad <= stock.stock_minimo && (
                                      <Badge variant="destructive" className="mt-1 text-xs">
                                        Stock bajo
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="pt-3 border-t">
                            <div className="flex items-center justify-between p-3 bg-primary/10 rounded-lg">
                              <span className="font-semibold">Stock Total:</span>
                              <span className="text-xl font-bold text-primary">
                                {productoDetalles.stock_total} unidades
                              </span>
                            </div>
                          </div>
                        </>
                      ) : (
                        <p className="text-center text-muted-foreground py-4">
                          No hay información de stock disponible
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Descripción si existe */}
                {productoDetalles.descripcion && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">Descripción</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">{productoDetalles.descripcion}</p>
                    </CardContent>
                  </Card>
                )}

                {/* Botón de cerrar */}
                <div className="flex justify-end pt-4">
                  <Button variant="outline" onClick={() => setDetallesDialog(false)}>
                    Cerrar
                  </Button>
                </div>
              </div>
            )
          })()}
        </DialogContent>
      </Dialog>

      {/* Modal de Reserva */}
      <Dialog open={reservaDialog} onOpenChange={setReservaDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bookmark className="h-5 w-5 text-blue-600" />
              Crear Reserva
            </DialogTitle>
          </DialogHeader>

          {productoParaReservar && (
            <div className="space-y-4 py-4">
              {/* Información del producto */}
              <div className="bg-muted/50 rounded-lg p-3 space-y-1">
                <p className="font-medium text-sm">
                  {(productoParaReservar as any).vehiculo_descripcion ||
                   `${productoParaReservar.marca} ${productoParaReservar.modelo}`}
                </p>
                <p className="text-xs text-muted-foreground">
                  Código: {productoParaReservar.codigo}
                </p>
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <p>
                    Stock disponible: <span className="font-medium text-green-600">{productoParaReservar.stock_total_disponible} unidades</span>
                  </p>
                  {productoParaReservar.stock_reservado && productoParaReservar.stock_reservado > 0 && (
                    <p className="text-orange-600">
                      ({productoParaReservar.stock_reservado} ya reservado por otros clientes)
                    </p>
                  )}
                </div>
              </div>

              {/* Formulario de reserva */}
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="cliente_nombre">
                    Nombre del Cliente <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="cliente_nombre"
                    placeholder="Ej: Juan Pérez"
                    value={datosReserva.cliente_nombre}
                    onChange={(e) => setDatosReserva({...datosReserva, cliente_nombre: e.target.value})}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cliente_telefono">
                    Teléfono <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="cliente_telefono"
                    placeholder="Ej: 351-1234567"
                    value={datosReserva.cliente_telefono}
                    onChange={(e) => setDatosReserva({...datosReserva, cliente_telefono: e.target.value})}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cliente_email">Email (opcional)</Label>
                  <Input
                    id="cliente_email"
                    type="email"
                    placeholder="Ej: cliente@email.com"
                    value={datosReserva.cliente_email}
                    onChange={(e) => setDatosReserva({...datosReserva, cliente_email: e.target.value})}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cantidad">
                    Cantidad <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="cantidad"
                    type="number"
                    min="1"
                    max={productoParaReservar.stock_total_disponible}
                    value={datosReserva.cantidad}
                    onChange={(e) => setDatosReserva({...datosReserva, cantidad: parseInt(e.target.value) || 1})}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notas">Notas (opcional)</Label>
                  <Textarea
                    id="notas"
                    placeholder="Observaciones adicionales..."
                    rows={3}
                    value={datosReserva.notas}
                    onChange={(e) => setDatosReserva({...datosReserva, notas: e.target.value})}
                  />
                </div>
              </div>

              {/* Info de vigencia */}
              <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-3 text-sm">
                <p className="text-blue-800 dark:text-blue-200">
                  ⏰ Esta reserva será válida por 48 horas
                </p>
              </div>

              {/* Botones */}
              <div className="flex gap-2 justify-end pt-2">
                <Button
                  variant="outline"
                  onClick={cerrarModalReserva}
                  disabled={guardandoReserva}
                >
                  Cancelar
                </Button>
                <Button
                  onClick={crearReserva}
                  disabled={guardandoReserva}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {guardandoReserva ? (
                    <>
                      <span className="animate-spin mr-2">⏳</span>
                      Creando...
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-4 w-4 mr-2" />
                      Crear Reserva
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal de Confirmación Post-Reserva */}
      <Dialog open={confirmacionDialog} onOpenChange={setConfirmacionDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Reserva Creada Exitosamente
            </DialogTitle>
          </DialogHeader>

          {reservaCreada && (
            <div className="space-y-4 py-4">
              {/* Mensaje de éxito */}
              <div className="bg-green-50 dark:bg-green-950/30 rounded-lg p-4 border border-green-200 dark:border-green-800">
                <p className="text-green-800 dark:text-green-200 text-center font-medium">
                  La reserva se ha creado correctamente
                </p>
              </div>

              {/* Detalles de la reserva */}
              <div className="space-y-3">
                <div className="bg-muted/50 rounded-lg p-3 space-y-2">
                  <div>
                    <p className="text-xs text-muted-foreground">Cliente</p>
                    <p className="font-semibold">{reservaCreada.cliente_nombre}</p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">Producto</p>
                    <p className="font-medium text-sm">
                      {reservaCreada.producto?.vehiculo_descripcion ||
                       `${reservaCreada.producto?.marca || ''} ${reservaCreada.producto?.modelo || ''}`}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Código: {reservaCreada.producto?.codigo}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">Cantidad reservada</p>
                    <p className="font-semibold">{reservaCreada.cantidad} unidades</p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">Válida hasta</p>
                    <p className="font-semibold text-blue-600">
                      {new Date(reservaCreada.fecha_vencimiento).toLocaleString('es-AR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
              </div>

              {/* Pregunta al usuario */}
              <div className="text-center text-sm text-muted-foreground">
                ¿Qué deseas hacer ahora?
              </div>

              {/* Botones de acción */}
              <div className="flex flex-col gap-2 pt-2">
                <Button
                  onClick={() => {
                    setConfirmacionDialog(false)
                    onNavigateToReservas?.()
                  }}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Bookmark className="h-4 w-4 mr-2" />
                  Ir a Módulo de Reservas
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setConfirmacionDialog(false)
                    // Recargar datos para reflejar el stock actualizado
                    cargarDatos()
                  }}
                >
                  Continuar en Ventas
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
