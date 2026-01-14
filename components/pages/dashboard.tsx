"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Package, ClipboardList, TrendingUp, AlertTriangle, CheckCircle, Clock } from "lucide-react"

interface DashboardProps {
  currentView: "local" | "almacen"
}

export function Dashboard({ currentView }: DashboardProps) {
  // Mock data - en una aplicación real vendría de una API
  const stats = {
    local: {
      stockTotal: 45,
      solicitudesPendientes: 8,
      ventasHoy: 12,
      stockBajo: 6,
    },
    almacen: {
      stockTotal: 1250,
      solicitudesPendientes: 23,
      enviosHoy: 15,
      stockBajo: 12,
    },
  }

  const solicitudesRecientes = [
    { id: "SOL-001", producto: "Toyota Corolla 2020", estado: "pendiente", fecha: "2024-01-15" },
    { id: "SOL-002", producto: "Ford Ranger 2019", estado: "enviado", fecha: "2024-01-14" },
    { id: "SOL-003", producto: "Chevrolet Onix 2021", estado: "recibido", fecha: "2024-01-13" },
  ]

  const productosPopulares = [
    { producto: "Toyota Corolla", solicitudes: 15 },
    { producto: "Ford Ranger", solicitudes: 12 },
    { producto: "Chevrolet Onix", solicitudes: 10 },
    { producto: "Volkswagen Amarok", solicitudes: 8 },
  ]

  const currentStats = currentView === "local" ? stats.local : stats.almacen

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case "pendiente":
        return { color: "secondary", icon: Clock }
      case "enviado":
        return { color: "default", icon: TrendingUp }
      case "recibido":
        return { color: "default", icon: CheckCircle }
      default:
        return { color: "outline", icon: AlertTriangle }
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Dashboard - {currentView === "local" ? "Local" : "Almacén"}
        </h1>
        <p className="text-muted-foreground">
          Resumen de actividad y estadísticas del {currentView === "local" ? "local" : "almacén"}
        </p>
      </div>

      {/* Estadísticas principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Stock Total</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{currentStats.stockTotal}</div>
            <p className="text-xs text-muted-foreground">productos disponibles</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Solicitudes Pendientes</CardTitle>
            <ClipboardList className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-secondary">{currentStats.solicitudesPendientes}</div>
            <p className="text-xs text-muted-foreground">en proceso</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {currentView === "local" ? "Ventas Hoy" : "Envíos Hoy"}
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-4">
              {currentView === "local" ? currentStats.ventasHoy : currentStats.enviosHoy}
            </div>
            <p className="text-xs text-muted-foreground">
              {currentView === "local" ? "productos vendidos" : "productos enviados"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Stock Bajo</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{currentStats.stockBajo}</div>
            <p className="text-xs text-muted-foreground">productos con stock bajo</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Solicitudes recientes */}
        <Card>
          <CardHeader>
            <CardTitle>Solicitudes Recientes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {solicitudesRecientes.map((solicitud) => {
                const estadoBadge = getEstadoBadge(solicitud.estado)
                const EstadoIcon = estadoBadge.icon

                return (
                  <div
                    key={solicitud.id}
                    className="flex items-center justify-between p-3 border border-border rounded-lg"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-sm">{solicitud.producto}</p>
                      <p className="text-xs text-muted-foreground">{solicitud.id}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={estadoBadge.color as any} className="flex items-center gap-1">
                        <EstadoIcon className="h-3 w-3" />
                        {solicitud.estado}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{solicitud.fecha}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Productos más solicitados */}
        <Card>
          <CardHeader>
            <CardTitle>Productos Más Solicitados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {productosPopulares.map((item, index) => (
                <div
                  key={item.producto}
                  className="flex items-center justify-between p-3 border border-border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center font-bold">
                      {index + 1}
                    </div>
                    <span className="font-medium text-sm">{item.producto}</span>
                  </div>
                  <Badge variant="outline">{item.solicitudes} solicitudes</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
