"use client"

import { Car, Menu, Search, User, LogOut, Settings } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useAuth } from "@/contexts/AuthContext"

interface HeaderProps {
  currentView: "local" | "almacen"
  onViewChange: (view: "local" | "almacen") => void
  searchQuery: string
  onSearchChange: (query: string) => void
  onMenuToggle: () => void
  onPageChange?: (page: string) => void
}

export function Header({ currentView, onViewChange, searchQuery, onSearchChange, onMenuToggle, onPageChange }: HeaderProps) {
  const { usuario, logout } = useAuth()

  const getInitials = (nombre: string, apellido: string) => {
    return `${nombre.charAt(0)}${apellido.charAt(0)}`.toUpperCase()
  }

  const getRoleBadge = (rol: string) => {
    const roles: Record<string, string> = {
      'administrador': 'Admin',
      'vendedor': 'Vendedor',
      'inventario': 'Inventario'
    }
    return roles[rol] || rol
  }

  return (
    <header className="bg-card border-b border-border sticky top-0 z-50">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onMenuToggle} className="md:hidden">
            <Menu className="h-5 w-5" />
          </Button>

          <div className="flex items-center gap-2">
            <div className="bg-primary p-2 rounded-lg">
              <Car className="h-6 w-6 text-primary-foreground" />
            </div>
            <div className="hidden sm:block">
              <h1 className="font-bold text-lg text-foreground">La Casa del Parabrisas</h1>
              <p className="text-sm text-muted-foreground">Sistema de Gestión</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 flex-1 max-w-2xl mx-4">
          <div className="flex items-center gap-2 flex-1">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por marca, modelo, año o código..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={currentView} onValueChange={onViewChange}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="local">Local</SelectItem>
                <SelectItem value="almacen">Glass Depot</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {usuario && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center gap-2 h-auto py-2">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-medium text-foreground">
                    {usuario.nombre} {usuario.apellido}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {getRoleBadge(usuario.rol)}
                  </p>
                </div>
                <Avatar className="h-9 w-9">
                  <AvatarImage src={usuario.foto_perfil} alt={usuario.nombre} />
                  <AvatarFallback>{getInitials(usuario.nombre, usuario.apellido)}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div>
                  <p className="font-medium">{usuario.nombre} {usuario.apellido}</p>
                  <p className="text-xs text-muted-foreground">{usuario.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onPageChange?.('perfil')}>
                <User className="mr-2 h-4 w-4" />
                <span>Mi Perfil</span>
              </DropdownMenuItem>
              {usuario.rol === 'administrador' && (
                <DropdownMenuItem onClick={() => onPageChange?.('configuracion')}>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Configuración</span>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout} className="text-red-600">
                <LogOut className="mr-2 h-4 w-4" />
                <span>Cerrar Sesión</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </header>
  )
}
