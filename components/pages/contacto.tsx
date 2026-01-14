"use client"

import type React from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MapPin, Phone, Mail, Clock, MessageSquare, Send } from "lucide-react"
import { useState } from "react"

export function Contacto() {
  const [formData, setFormData] = useState({
    nombre: "",
    email: "",
    telefono: "",
    asunto: "",
    mensaje: "",
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // En una aplicación real, aquí se enviaría el formulario
    console.log("Formulario enviado:", formData)
    alert("Mensaje enviado correctamente. Nos pondremos en contacto contigo pronto.")
    setFormData({
      nombre: "",
      email: "",
      telefono: "",
      asunto: "",
      mensaje: "",
    })
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const contactInfo = [
    {
      icon: MapPin,
      titulo: "Dirección",
      contenido: ["Av. Colón 1234, Córdoba Capital", "Córdoba, Argentina (5000)"],
    },
    {
      icon: Phone,
      titulo: "Teléfonos",
      contenido: ["+54 351 123-4567", "+54 351 987-6543", "WhatsApp: +54 9 351 555-0123"],
    },
    {
      icon: Mail,
      titulo: "Email",
      contenido: [
        "info@lacasadelparabrisas.com.ar",
        "ventas@lacasadelparabrisas.com.ar",
        "soporte@lacasadelparabrisas.com.ar",
      ],
    },
    {
      icon: Clock,
      titulo: "Horarios",
      contenido: ["Lunes a Viernes: 8:00 - 18:00", "Sábados: 8:00 - 13:00", "Emergencias 24hs: +54 9 351 911-2233"],
    },
  ]

  return (
    <div className="space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold text-foreground">Contacto</h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Estamos aquí para ayudarte. Contáctanos por cualquier consulta sobre nuestros productos y servicios.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Información de contacto */}
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-foreground">Información de Contacto</h2>

          {contactInfo.map((info, index) => {
            const Icon = info.icon
            return (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-3">
                    <div className="bg-primary p-2 rounded-lg">
                      <Icon className="h-5 w-5 text-primary-foreground" />
                    </div>
                    {info.titulo}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1">
                    {info.contenido.map((item, itemIndex) => (
                      <p key={itemIndex} className="text-muted-foreground">
                        {item}
                      </p>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )
          })}

          {/* Mapa placeholder */}
          <Card>
            <CardHeader>
              <CardTitle>Ubicación</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-muted rounded-lg h-48 flex items-center justify-center">
                <div className="text-center">
                  <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                  <p className="text-muted-foreground">Mapa interactivo</p>
                  <p className="text-sm text-muted-foreground">Av. Colón 1234, Córdoba Capital</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Formulario de contacto */}
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-foreground">Envíanos un Mensaje</h2>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-primary" />
                Formulario de Contacto
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="nombre">Nombre completo *</Label>
                    <Input
                      id="nombre"
                      required
                      value={formData.nombre}
                      onChange={(e) => handleInputChange("nombre", e.target.value)}
                      placeholder="Tu nombre completo"
                    />
                  </div>
                  <div>
                    <Label htmlFor="telefono">Teléfono</Label>
                    <Input
                      id="telefono"
                      value={formData.telefono}
                      onChange={(e) => handleInputChange("telefono", e.target.value)}
                      placeholder="+54 351 123-4567"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                    placeholder="tu@email.com"
                  />
                </div>

                <div>
                  <Label htmlFor="asunto">Asunto *</Label>
                  <Select
                    required
                    value={formData.asunto}
                    onValueChange={(value) => handleInputChange("asunto", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona el motivo de tu consulta" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cotizacion">Solicitar cotización</SelectItem>
                      <SelectItem value="instalacion">Consulta sobre instalación</SelectItem>
                      <SelectItem value="garantia">Reclamo de garantía</SelectItem>
                      <SelectItem value="servicio-domicilio">Servicio a domicilio</SelectItem>
                      <SelectItem value="stock">Consulta de stock</SelectItem>
                      <SelectItem value="otro">Otro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="mensaje">Mensaje *</Label>
                  <Textarea
                    id="mensaje"
                    required
                    value={formData.mensaje}
                    onChange={(e) => handleInputChange("mensaje", e.target.value)}
                    placeholder="Describe tu consulta o solicitud..."
                    rows={5}
                  />
                </div>

                <Button type="submit" className="w-full">
                  <Send className="h-4 w-4 mr-2" />
                  Enviar Mensaje
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Información adicional */}
          <Card>
            <CardHeader>
              <CardTitle>Respuesta Rápida</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-primary" />
                  <span className="text-sm">Llamadas: Respuesta inmediata</span>
                </div>
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-primary" />
                  <span className="text-sm">WhatsApp: Respuesta en minutos</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-primary" />
                  <span className="text-sm">Email: Respuesta en 24 horas</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
