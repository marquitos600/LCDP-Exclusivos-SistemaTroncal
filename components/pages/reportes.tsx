"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts"
import { TrendingUp, Package, ClipboardList, Calendar, Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useState } from "react"

export function Reportes() {
  const [selectedPeriod, setSelectedPeriod] = useState("mes")

  // Mock data para los gráficos
  const ventasData = [
    { mes: "Ene", ventas: 45, solicitudes: 12 },
    { mes: "Feb", ventas: 52, solicitudes: 18 },
    { mes: "Mar", ventas: 38, solicitudes: 15 },
    { mes: "Abr", ventas: 61, solicitudes: 22 },
    { mes: "May", ventas: 55, solicitudes: 19 },
    { mes: "Jun", ventas: 67, solicitudes: 25 },
  ]

  const productosData = [
    { name: "Toyota", value: 35, color: "#0d6efd" },
    { name: "Ford", value: 25, color: "#6c757d" },
    { name: "Chevrolet", value: 20, color: "#28a745" },
    { name: "Volkswagen", value: 15, color: "#ffc107" },
    { name: "Otros", value: 5, color: "#dc2626" },
  ]

  const estadisticasGenerales = {
    totalVentas: 318,
    totalSolicitudes: 111,
    promedioTiempoEntrega: 3.2,
    satisfaccionCliente: 4.7,
  }

  const productosPopulares = [
    { producto: "Toyota Corolla 2020-2023", ventas: 45, porcentaje: 14.2 },
    { producto: "Ford Ranger 2019-2023", ventas: 38, porcentaje: 11.9 },
    { producto: "Chevrolet Onix 2021-2023", ventas: 32, porcentaje: 10.1 },
    { producto: "Volkswagen Amarok 2020-2023", ventas: 28, porcentaje: 8.8 },
    { producto: "Honda Civic 2022-2023", ventas: 25, porcentaje: 7.9 },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Reportes y Análisis</h1>
          <p className="text-muted-foreground">Estadísticas de ventas, inventario y solicitudes</p>
        </div>

        <div className="flex gap-2">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semana">Esta semana</SelectItem>
              <SelectItem value="mes">Este mes</SelectItem>
              <SelectItem value="trimestre">Este trimestre</SelectItem>
              <SelectItem value="año">Este año</SelectItem>
            </SelectContent>
          </Select>

          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Estadísticas principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Ventas</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{estadisticasGenerales.totalVentas}</div>
            <p className="text-xs text-muted-foreground">+12% vs mes anterior</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Solicitudes</CardTitle>
            <ClipboardList className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-secondary">{estadisticasGenerales.totalSolicitudes}</div>
            <p className="text-xs text-muted-foreground">+8% vs mes anterior</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tiempo Promedio</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-4">{estadisticasGenerales.promedioTiempoEntrega} días</div>
            <p className="text-xs text-muted-foreground">-0.3 días vs mes anterior</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Satisfacción</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-5">{estadisticasGenerales.satisfaccionCliente}/5</div>
            <p className="text-xs text-muted-foreground">+0.2 vs mes anterior</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico de ventas y solicitudes */}
        <Card>
          <CardHeader>
            <CardTitle>Ventas y Solicitudes por Mes</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={ventasData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="mes" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="ventas" fill="#0d6efd" name="Ventas" />
                <Bar dataKey="solicitudes" fill="#6c757d" name="Solicitudes" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Gráfico de distribución por marca */}
        <Card>
          <CardHeader>
            <CardTitle>Distribución por Marca</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={productosData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {productosData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Productos más populares */}
      <Card>
        <CardHeader>
          <CardTitle>Productos Más Vendidos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {productosPopulares.map((item, index) => (
              <div
                key={item.producto}
                className="flex items-center justify-between p-3 border border-border rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm flex items-center justify-center font-bold">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{item.producto}</p>
                    <p className="text-xs text-muted-foreground">{item.porcentaje}% del total</p>
                  </div>
                </div>
                <Badge variant="outline">{item.ventas} ventas</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
