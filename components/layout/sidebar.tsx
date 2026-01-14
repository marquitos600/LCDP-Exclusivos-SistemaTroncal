"use client"

import {
  Home,
  Package,
  ClipboardList,
  BarChart3,
  Users,
  Settings,
  Phone,
  Info,
  History,
  ShoppingCart,
  Bookmark,
  ArrowRightLeft,
  FileText,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"

interface SidebarProps {
  currentPage: string
  onPageChange: (page: string) => void
  isOpen: boolean
  onClose: () => void
}

const menuItems = [
  { id: "dashboard", label: "Dashboard", icon: Home },
  { id: "ventas", label: "Ventas", icon: ShoppingCart },
  { id: "reservas", label: "Reservas", icon: Bookmark },
  { id: "inventario", label: "Inventario", icon: Package },
  { id: "movimientos-stock", label: "Movimientos de Stock", icon: History },
  { id: "solicitudes", label: "Transferencias", icon: ArrowRightLeft },
  { id: "pedidos", label: "Pedidos", icon: FileText },
  { id: "reportes", label: "Reportes", icon: BarChart3 },
  { id: "usuarios", label: "Usuarios", icon: Users },
  { id: "configuracion", label: "Configuración", icon: Settings },
]

const secondaryItems = [
  { id: "sobre-nosotros", label: "Sobre Nosotros", icon: Info },
  { id: "contacto", label: "Contacto", icon: Phone },
]

export function Sidebar({ currentPage, onPageChange, isOpen, onClose }: SidebarProps) {
  const { tienePermiso } = useAuth()
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={onClose} />}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-50 h-full w-64 bg-sidebar border-r border-sidebar-border transform transition-transform duration-200 ease-in-out md:relative md:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex flex-col h-full">
          <div className="p-4 border-b border-sidebar-border">
            <h2 className="font-semibold text-sidebar-foreground">LCDP - Exclusivos</h2>
          </div>

          <nav className="flex-1 p-4 space-y-2">
            {menuItems
              .filter((item) => tienePermiso(item.id, 'ver'))
              .map((item) => {
                const Icon = item.icon
                return (
                  <Button
                    key={item.id}
                    variant={currentPage === item.id ? "default" : "ghost"}
                    className={cn(
                      "w-full justify-start gap-3",
                      currentPage === item.id
                        ? "bg-sidebar-primary text-sidebar-primary-foreground"
                        : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    )}
                    onClick={() => {
                      onPageChange(item.id)
                      onClose()
                    }}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Button>
                )
              })}
          </nav>

          <div className="p-4 border-t border-sidebar-border space-y-2">
            {secondaryItems.map((item) => {
              const Icon = item.icon
              return (
                <Button
                  key={item.id}
                  variant={currentPage === item.id ? "default" : "ghost"}
                  className={cn(
                    "w-full justify-start gap-3",
                    currentPage === item.id
                      ? "bg-sidebar-primary text-sidebar-primary-foreground"
                      : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  )}
                  onClick={() => {
                    onPageChange(item.id)
                    onClose()
                  }}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Button>
              )
            })}
          </div>
        </div>
      </aside>
    </>
  )
}
