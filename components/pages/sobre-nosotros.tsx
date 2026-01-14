"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Users, Award, Truck, Shield } from "lucide-react"

export function SobreNosotros() {
  const servicios = [
    {
      icon: Shield,
      titulo: "Instalación Profesional",
      descripcion: "Técnicos certificados con más de 10 años de experiencia en instalación de parabrisas",
    },
    {
      icon: Truck,
      titulo: "Servicio a Domicilio",
      descripcion: "Llevamos nuestro servicio hasta tu ubicación en toda la ciudad de Córdoba",
    },
    {
      icon: Award,
      titulo: "Garantía Extendida",
      descripcion: "Todos nuestros productos cuentan con garantía de 12 meses contra defectos",
    },
    {
      icon: Users,
      titulo: "Atención Personalizada",
      descripcion: "Asesoramiento especializado para encontrar el parabrisas ideal para tu vehículo",
    },
  ]

  const estadisticas = [
    { numero: "15+", descripcion: "Años de experiencia" },
    { numero: "5000+", descripcion: "Clientes satisfechos" },
    { numero: "50+", descripcion: "Marcas disponibles" },
    { numero: "24/7", descripcion: "Servicio de emergencia" },
  ]

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold text-foreground">Sobre La Casa del Parabrisas</h1>
        <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
          Somos una empresa familiar cordobesa especializada en la venta e instalación de parabrisas para todo tipo de
          vehículos. Con más de 15 años de experiencia, nos hemos consolidado como líderes en el mercado local.
        </p>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {estadisticas.map((stat, index) => (
          <Card key={index} className="text-center">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-primary mb-2">{stat.numero}</div>
              <p className="text-sm text-muted-foreground">{stat.descripcion}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Historia */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-5 w-5 text-primary" />
            Nuestra Historia
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            Fundada en 2009 por la familia Rodríguez, La Casa del Parabrisas nació con el objetivo de brindar soluciones
            integrales en vidrios automotrices a los habitantes de Córdoba y alrededores. Lo que comenzó como un pequeño
            taller familiar, hoy se ha convertido en una empresa de referencia en el sector.
          </p>
          <p className="text-muted-foreground">
            A lo largo de los años, hemos invertido en tecnología de punta, capacitación continua de nuestro personal y
            la ampliación de nuestro stock para poder ofrecer parabrisas para todas las marcas y modelos del mercado
            argentino.
          </p>
          <p className="text-muted-foreground">
            Nuestro compromiso con la calidad y la satisfacción del cliente nos ha permitido construir relaciones
            duraderas y convertirnos en la primera opción de talleres, concesionarias y particulares en toda la
            provincia.
          </p>
        </CardContent>
      </Card>

      {/* Servicios */}
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-6 text-center">Nuestros Servicios</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {servicios.map((servicio, index) => {
            const Icon = servicio.icon
            return (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-3">
                    <div className="bg-primary p-2 rounded-lg">
                      <Icon className="h-5 w-5 text-primary-foreground" />
                    </div>
                    {servicio.titulo}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{servicio.descripcion}</p>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* Misión y Visión */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-primary">Nuestra Misión</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Proporcionar soluciones integrales en vidrios automotrices con la más alta calidad, brindando un servicio
              personalizado y profesional que supere las expectativas de nuestros clientes, contribuyendo a su seguridad
              y tranquilidad en la ruta.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-primary">Nuestra Visión</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Ser la empresa líder en vidrios automotrices en la región centro del país, reconocida por nuestra
              excelencia en el servicio, innovación tecnológica y compromiso con la satisfacción total de nuestros
              clientes.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Certificaciones */}
      <Card>
        <CardHeader>
          <CardTitle>Certificaciones y Calidad</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <Badge variant="outline" className="mb-2">
                ISO 9001
              </Badge>
              <p className="text-xs text-muted-foreground">Gestión de Calidad</p>
            </div>
            <div className="text-center">
              <Badge variant="outline" className="mb-2">
                DOT
              </Badge>
              <p className="text-xs text-muted-foreground">Estándar Internacional</p>
            </div>
            <div className="text-center">
              <Badge variant="outline" className="mb-2">
                ECE
              </Badge>
              <p className="text-xs text-muted-foreground">Normativa Europea</p>
            </div>
            <div className="text-center">
              <Badge variant="outline" className="mb-2">
                INMETRO
              </Badge>
              <p className="text-xs text-muted-foreground">Certificación Nacional</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
