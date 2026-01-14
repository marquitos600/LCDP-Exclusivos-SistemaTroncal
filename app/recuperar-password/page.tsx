"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { Mail, ArrowLeft, Loader2, CheckCircle } from "lucide-react"

export default function RecuperarPasswordPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [enviado, setEnviado] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!email.trim()) {
      toast.error("Por favor ingresa tu email")
      return
    }

    try {
      setEnviando(true)

      const response = await fetch("/api/auth/recuperar-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      })

      const data = await response.json()

      if (data.success) {
        setEnviado(true)
        toast.success("Instrucciones enviadas a tu email")
      } else {
        toast.error(data.error || "Error al enviar instrucciones")
      }
    } catch (error) {
      console.error("Error:", error)
      toast.error("Error al enviar instrucciones")
    } finally {
      setEnviando(false)
    }
  }

  if (enviado) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
        <Card className="w-full max-w-md shadow-2xl">
          <CardHeader className="space-y-1 text-center">
            <div className="flex justify-center mb-4">
              <div className="h-16 w-16 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold">Revisa tu Email</CardTitle>
            <CardDescription className="text-base">
              Te hemos enviado instrucciones para restablecer tu contraseña
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted p-4 rounded-md text-sm">
              <p className="mb-2">
                <strong>Email enviado a:</strong>
              </p>
              <p className="font-mono text-primary">{email}</p>
            </div>

            <div className="space-y-2 text-sm text-muted-foreground">
              <p>1. Revisa tu bandeja de entrada y spam</p>
              <p>2. Copia el código de 6 dígitos del email</p>
              <p>3. Úsalo en la página de restablecimiento de contraseña</p>
            </div>

            <div className="flex flex-col gap-2">
              <Button
                onClick={() => router.push("/restablecer-password")}
                className="w-full"
              >
                Ir a Restablecer Contraseña
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push("/login")}
                className="w-full"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver al Login
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <div className="h-16 w-16 rounded-full bg-primary flex items-center justify-center">
              <Mail className="h-8 w-8 text-primary-foreground" />
            </div>
          </div>
          <CardTitle className="text-3xl font-bold">Recuperar Contraseña</CardTitle>
          <CardDescription className="text-base">
            Ingresa tu email para recibir instrucciones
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
                disabled={enviando}
                autoComplete="email"
                className="h-11"
              />
            </div>

            <div className="bg-muted p-3 rounded-md">
              <p className="text-sm text-muted-foreground">
                Te enviaremos un código de 6 dígitos a tu email para que puedas
                restablecer tu contraseña de forma segura.
              </p>
            </div>

            <Button
              type="submit"
              className="w-full h-11 text-base"
              disabled={enviando || !email.trim()}
            >
              {enviando ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  <Mail className="mr-2 h-4 w-4" />
                  Enviar Instrucciones
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/login")}
              className="w-full"
              disabled={enviando}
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
