"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { Lock, ArrowLeft, Loader2, Eye, EyeOff } from "lucide-react"

export default function RestablecerPasswordPage() {
  const router = useRouter()
  const [codigo, setCodigo] = useState("")
  const [email, setEmail] = useState("")
  const [passwordNueva, setPasswordNueva] = useState("")
  const [passwordConfirmacion, setPasswordConfirmacion] = useState("")
  const [mostrarPassword, setMostrarPassword] = useState(false)
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false)
  const [restableciendo, setRestableciendo] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validaciones
    if (!email.trim() || !codigo.trim() || !passwordNueva.trim() || !passwordConfirmacion.trim()) {
      toast.error("Todos los campos son obligatorios")
      return
    }

    if (codigo.length !== 6) {
      toast.error("El código debe tener 6 dígitos")
      return
    }

    if (passwordNueva.length < 6) {
      toast.error("La contraseña debe tener al menos 6 caracteres")
      return
    }

    if (passwordNueva !== passwordConfirmacion) {
      toast.error("Las contraseñas no coinciden")
      return
    }

    try {
      setRestableciendo(true)

      const response = await fetch("/api/auth/restablecer-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          token: codigo.trim(),
          nueva_password: passwordNueva,
        }),
      })

      const data = await response.json()

      if (data.success) {
        toast.success("Contraseña restablecida exitosamente")
        setTimeout(() => {
          router.push("/login")
        }, 1500)
      } else {
        toast.error(data.error || "Error al restablecer contraseña")
      }
    } catch (error) {
      console.error("Error:", error)
      toast.error("Error al restablecer contraseña")
    } finally {
      setRestableciendo(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <div className="h-16 w-16 rounded-full bg-primary flex items-center justify-center">
              <Lock className="h-8 w-8 text-primary-foreground" />
            </div>
          </div>
          <CardTitle className="text-3xl font-bold">Restablecer Contraseña</CardTitle>
          <CardDescription className="text-base">
            Ingresa el código que recibiste por email
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="tu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={restableciendo}
                autoComplete="email"
                className="h-11"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="codigo">Código de Verificación</Label>
              <Input
                id="codigo"
                type="text"
                placeholder="000000"
                value={codigo}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, "").slice(0, 6)
                  setCodigo(value)
                }}
                required
                disabled={restableciendo}
                maxLength={6}
                className="h-11 text-center text-2xl tracking-widest font-mono"
              />
              <p className="text-xs text-muted-foreground">
                Ingresa el código de 6 dígitos que recibiste por email
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password_nueva">Nueva Contraseña</Label>
              <div className="relative">
                <Input
                  id="password_nueva"
                  type={mostrarPassword ? "text" : "password"}
                  placeholder="Nueva contraseña"
                  value={passwordNueva}
                  onChange={(e) => setPasswordNueva(e.target.value)}
                  required
                  disabled={restableciendo}
                  autoComplete="new-password"
                  className="h-11 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setMostrarPassword(!mostrarPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                >
                  {mostrarPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password_confirmacion">Confirmar Contraseña</Label>
              <div className="relative">
                <Input
                  id="password_confirmacion"
                  type={mostrarConfirmacion ? "text" : "password"}
                  placeholder="Confirma tu contraseña"
                  value={passwordConfirmacion}
                  onChange={(e) => setPasswordConfirmacion(e.target.value)}
                  required
                  disabled={restableciendo}
                  autoComplete="new-password"
                  className="h-11 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setMostrarConfirmacion(!mostrarConfirmacion)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                >
                  {mostrarConfirmacion ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="bg-muted p-3 rounded-md">
              <p className="text-sm text-muted-foreground">
                <strong>Requisitos de contraseña:</strong>
              </p>
              <ul className="text-sm text-muted-foreground mt-1 list-disc list-inside">
                <li>Mínimo 6 caracteres</li>
                <li>Las contraseñas deben coincidir</li>
              </ul>
            </div>

            <Button
              type="submit"
              className="w-full h-11 text-base"
              disabled={
                restableciendo ||
                !email.trim() ||
                !codigo.trim() ||
                !passwordNueva.trim() ||
                !passwordConfirmacion.trim()
              }
            >
              {restableciendo ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Restableciendo...
                </>
              ) : (
                <>
                  <Lock className="mr-2 h-4 w-4" />
                  Restablecer Contraseña
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/login")}
              className="w-full"
              disabled={restableciendo}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver al Login
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
