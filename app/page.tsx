"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/AuthContext"
import { Header } from "@/components/layout/header"
import { Sidebar } from "@/components/layout/sidebar"
import { Dashboard } from "@/components/pages/dashboard"
import { Inventario } from "@/components/pages/inventario"
import { MovimientosStock } from "@/components/pages/movimientos-stock"
import { Transferencias } from "@/components/pages/transferencias"
import { Pedidos } from "@/components/pages/pedidos"
import { Reportes } from "@/components/pages/reportes"
import { SobreNosotros } from "@/components/pages/sobre-nosotros"
import { Contacto } from "@/components/pages/contacto"
import { Ventas } from "@/components/pages/ventas"
import { Reservas } from "@/components/pages/reservas"
import { Usuarios } from "@/components/pages/usuarios"
import { Perfil } from "@/components/pages/perfil"
import { Configuracion } from "@/components/pages/configuracion"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function Home() {
  const router = useRouter()
  const { usuario, cargando, tienePermiso } = useAuth()
  const [currentPage, setCurrentPage] = useState("dashboard")
  const [currentView, setCurrentView] = useState<"local" | "almacen">("almacen")
  const [searchQuery, setSearchQuery] = useState("")
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Verificar autenticación
  useEffect(() => {
    if (!cargando && !usuario) {
      router.push('/login')
    }
  }, [usuario, cargando, router])

  // Mostrar loader mientras verifica autenticación
  if (cargando) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Verificando sesión...</p>
        </div>
      </div>
    )
  }

  // Si no está autenticado, no mostrar nada (se redirigirá)
  if (!usuario) {
    return null
  }

  const renderPage = () => {
    // Verificar permisos (excepto para páginas públicas y perfil)
    const paginasPublicas = ['sobre-nosotros', 'contacto', 'perfil']
    const esPaginaPublica = paginasPublicas.includes(currentPage)

    if (!esPaginaPublica && !tienePermiso(currentPage, 'ver')) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-2">Acceso Denegado</h2>
            <p className="text-muted-foreground mb-4">
              No tienes permisos para acceder a esta página
            </p>
            <Button onClick={() => setCurrentPage('dashboard')}>
              Volver al Dashboard
            </Button>
          </div>
        </div>
      )
    }

    switch (currentPage) {
      case "dashboard":
        return <Dashboard currentView={currentView} />
      case "ventas":
        return <Ventas onNavigateToReservas={() => setCurrentPage("reservas")} />
      case "reservas":
        return <Reservas />
      case "inventario":
        return <Inventario currentView={currentView} searchQuery={searchQuery} />
      case "movimientos-stock":
        return <MovimientosStock />
      case "solicitudes":
        return <Transferencias />
      case "pedidos":
        return <Pedidos />
      case "reportes":
        return <Reportes />
      case "usuarios":
        return <Usuarios />
      case "perfil":
        return <Perfil />
      case "configuracion":
        return <Configuracion />
      case "sobre-nosotros":
        return <SobreNosotros />
      case "contacto":
        return <Contacto />
      default:
        return <Dashboard currentView={currentView} />
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="flex">
        <Sidebar
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <div className="flex-1 flex flex-col min-h-screen">
          <Header
            currentView={currentView}
            onViewChange={setCurrentView}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
            onPageChange={setCurrentPage}
          />

          <main className="flex-1 p-6">{renderPage()}</main>
        </div>
      </div>
    </div>
  )
}
