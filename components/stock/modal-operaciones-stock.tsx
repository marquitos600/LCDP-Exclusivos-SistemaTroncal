"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { AlertCircle, Package, ArrowRightLeft, Plus, Minus, Settings } from "lucide-react"
import { toast } from "sonner"
import { Almacen, OperacionStock, ProductoConStock } from "@/lib/types/stock"

interface ModalOperacionesStockProps {
  isOpen: boolean
  onClose: () => void
  producto: ProductoConStock | null
  almacenes: Almacen[]
  onOperacionExitosa: () => void
}

export function ModalOperacionesStock({
  isOpen,
  onClose,
  producto,
  almacenes,
  onOperacionExitosa
}: ModalOperacionesStockProps) {
  const [tipoOperacion, setTipoOperacion] = useState<'ingreso' | 'egreso' | 'transferencia' | 'ajuste'>('ingreso')
  const [cantidad, setCantidad] = useState('')
  const [almacenOrigen, setAlmacenOrigen] = useState('')
  const [almacenDestino, setAlmacenDestino] = useState('')
  const [motivo, setMotivo] = useState('')
  const [referencia, setReferencia] = useState('')
  const [notas, setNotas] = useState('')
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    if (isOpen && producto) {
      // Reset form when modal opens
      setCantidad('')
      setAlmacenOrigen('')
      setAlmacenDestino('')
      setMotivo('')
      setReferencia('')
      setNotas('')
    }
  }, [isOpen, producto])

  const getIconoOperacion = (tipo: string) => {
    switch (tipo) {
      case 'ingreso': return <Plus className="h-4 w-4" />
      case 'egreso': return <Minus className="h-4 w-4" />
      case 'transferencia': return <ArrowRightLeft className="h-4 w-4" />
      case 'ajuste': return <Settings className="h-4 w-4" />
      default: return <Package className="h-4 w-4" />
    }
  }

  const getColorOperacion = (tipo: string) => {
    switch (tipo) {
      case 'ingreso': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'egreso': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
      case 'transferencia': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      case 'ajuste': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
    }
  }

  const getStockAlmacen = (almacenId: string) => {
    if (!producto) return 0
    const stock = producto.stock_por_almacen.find(s => s.almacen_id === almacenId)
    return stock?.cantidad || 0
  }

  const validarFormulario = () => {
    const errores: string[] = []

    if (!cantidad || parseInt(cantidad) <= 0) {
      errores.push('La cantidad debe ser mayor a 0')
    }

    switch (tipoOperacion) {
      case 'ingreso':
        if (!almacenDestino) errores.push('Seleccione un almacén de destino')
        break
      case 'egreso':
        if (!almacenOrigen) errores.push('Seleccione un almacén de origen')
        if (almacenOrigen && getStockAlmacen(almacenOrigen) < parseInt(cantidad || '0')) {
          errores.push('Stock insuficiente en el almacén seleccionado')
        }
        break
      case 'transferencia':
        if (!almacenOrigen) errores.push('Seleccione un almacén de origen')
        if (!almacenDestino) errores.push('Seleccione un almacén de destino')
        if (almacenOrigen === almacenDestino) errores.push('Los almacenes deben ser diferentes')
        if (almacenOrigen && getStockAlmacen(almacenOrigen) < parseInt(cantidad || '0')) {
          errores.push('Stock insuficiente en el almacén de origen')
        }
        break
      case 'ajuste':
        if (!almacenDestino) errores.push('Seleccione un almacén')
        break
    }

    return errores
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!producto) return

    const errores = validarFormulario()
    if (errores.length > 0) {
      errores.forEach(error => toast.error(error))
      return
    }

    setCargando(true)

    try {
      const operacion: OperacionStock = {
        tipo: tipoOperacion,
        producto_id: producto.id,
        cantidad: parseInt(cantidad),
        almacen_origen_id: almacenOrigen || undefined,
        almacen_destino_id: almacenDestino || undefined,
        motivo,
        referencia,
        notas,
        usuario: 'Usuario Sistema' // En una app real esto vendría del contexto de usuario
      }

      const response = await fetch('/api/stock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(operacion)
      })

      const result = await response.json()

      if (result.success) {
        toast.success('Operación ejecutada exitosamente')
        onOperacionExitosa()
        onClose()
      } else {
        toast.error(result.error || 'Error al ejecutar la operación')
        if (result.errores) {
          result.errores.forEach((error: string) => toast.error(error))
        }
      }

    } catch (error) {
      console.error('Error:', error)
      toast.error('Error de conexión')
    } finally {
      setCargando(false)
    }
  }

  if (!producto) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Operación de Stock - {producto.marca} {producto.modelo}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Información del producto */}
          <div className="bg-muted/50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">Información del Producto</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Código:</span>
                <p className="font-mono">{producto.codigo}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Tipo:</span>
                <p className="capitalize">{producto.tipo}</p>
              </div>
              <div className="col-span-2">
                <span className="text-muted-foreground">Stock por almacén:</span>
                <div className="flex gap-2 mt-1">
                  {producto.stock_por_almacen.map((stock) => (
                    <Badge
                      key={stock.almacen_id}
                      variant={stock.cantidad <= stock.stock_minimo ? "destructive" : "outline"}
                    >
                      {stock.almacen_nombre}: {stock.cantidad} unidades
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Tipo de operación */}
            <div className="grid grid-cols-4 gap-2">
              {[
                { value: 'ingreso', label: 'Ingreso', desc: 'Agregar stock' },
                { value: 'egreso', label: 'Egreso', desc: 'Quitar stock' },
                { value: 'transferencia', label: 'Transferencia', desc: 'Mover entre almacenes' },
                { value: 'ajuste', label: 'Ajuste', desc: 'Corregir stock' }
              ].map((tipo) => (
                <button
                  key={tipo.value}
                  type="button"
                  onClick={() => setTipoOperacion(tipo.value as any)}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    tipoOperacion === tipo.value
                      ? 'border-primary bg-primary/10'
                      : 'border-border hover:bg-muted/50'
                  }`}
                >
                  <div className={`flex items-center gap-2 mb-1 ${getColorOperacion(tipo.value)}`}>
                    {getIconoOperacion(tipo.value)}
                    <span className="font-medium text-sm">{tipo.label}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{tipo.desc}</p>
                </button>
              ))}
            </div>

            <Separator />

            {/* Campos específicos por tipo de operación */}
            <div className="grid grid-cols-2 gap-4">
              {/* Almacén origen (para egreso y transferencia) */}
              {(tipoOperacion === 'egreso' || tipoOperacion === 'transferencia') && (
                <div className="space-y-2">
                  <Label htmlFor="almacen-origen">Almacén de Origen</Label>
                  <Select value={almacenOrigen} onValueChange={setAlmacenOrigen}>
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar almacén" />
                    </SelectTrigger>
                    <SelectContent>
                      {almacenes.map((almacen) => {
                        const stock = getStockAlmacen(almacen.id)
                        return (
                          <SelectItem key={almacen.id} value={almacen.id}>
                            <div className="flex items-center justify-between w-full">
                              <span>{almacen.nombre}</span>
                              <Badge variant="outline" className="ml-2">
                                {stock} unidades
                              </Badge>
                            </div>
                          </SelectItem>
                        )
                      })}
                    </SelectContent>
                  </Select>
                  {almacenOrigen && (
                    <p className="text-xs text-muted-foreground">
                      Stock disponible: {getStockAlmacen(almacenOrigen)} unidades
                    </p>
                  )}
                </div>
              )}

              {/* Almacén destino (para ingreso, transferencia y ajuste) */}
              {(tipoOperacion === 'ingreso' || tipoOperacion === 'transferencia' || tipoOperacion === 'ajuste') && (
                <div className="space-y-2">
                  <Label htmlFor="almacen-destino">
                    {tipoOperacion === 'ajuste' ? 'Almacén' : 'Almacén de Destino'}
                  </Label>
                  <Select value={almacenDestino} onValueChange={setAlmacenDestino}>
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar almacén" />
                    </SelectTrigger>
                    <SelectContent>
                      {almacenes.map((almacen) => {
                        const stock = getStockAlmacen(almacen.id)
                        return (
                          <SelectItem key={almacen.id} value={almacen.id}>
                            <div className="flex items-center justify-between w-full">
                              <span>{almacen.nombre}</span>
                              <Badge variant="outline" className="ml-2">
                                {stock} unidades
                              </Badge>
                            </div>
                          </SelectItem>
                        )
                      })}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            {/* Cantidad */}
            <div className="space-y-2">
              <Label htmlFor="cantidad">
                {tipoOperacion === 'ajuste' ? 'Nueva Cantidad' : 'Cantidad'}
              </Label>
              <Input
                id="cantidad"
                type="number"
                min="1"
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
                placeholder={tipoOperacion === 'ajuste' ? 'Cantidad final deseada' : 'Cantidad a operar'}
                required
              />
              {tipoOperacion === 'ajuste' && almacenDestino && (
                <p className="text-xs text-muted-foreground">
                  Stock actual: {getStockAlmacen(almacenDestino)} unidades
                </p>
              )}
            </div>

            {/* Campos adicionales */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="motivo">Motivo</Label>
                <Input
                  id="motivo"
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  placeholder="Motivo de la operación"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="referencia">Referencia</Label>
                <Input
                  id="referencia"
                  value={referencia}
                  onChange={(e) => setReferencia(e.target.value)}
                  placeholder="Nº de orden, factura, etc."
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notas">Notas Adicionales</Label>
              <Textarea
                id="notas"
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder="Información adicional sobre la operación"
                rows={3}
              />
            </div>

            {/* Validaciones en tiempo real */}
            {almacenOrigen && cantidad && getStockAlmacen(almacenOrigen) < parseInt(cantidad) && (
              <div className="flex items-center gap-2 p-3 bg-destructive/10 text-destructive rounded-lg">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">
                  Stock insuficiente. Disponible: {getStockAlmacen(almacenOrigen)} unidades
                </span>
              </div>
            )}

            {/* Botones */}
            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={cargando || validarFormulario().length > 0}
                className={getColorOperacion(tipoOperacion)}
              >
                {cargando ? 'Procesando...' : `Ejecutar ${tipoOperacion}`}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
