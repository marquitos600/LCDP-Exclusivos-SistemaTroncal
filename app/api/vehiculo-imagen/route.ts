import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const vehiculo = searchParams.get('vehiculo')

  if (!vehiculo) {
    return NextResponse.json({ error: 'Falta parámetro vehiculo' }, { status: 400 })
  }

  try {
    // Limpiar el nombre del vehículo
    const cleanName = vehiculo
      .replace(/\d{2}-\d{2}/g, '') // Quitar rangos de años
      .replace(/\d{4}/g, '') // Quitar años individuales
      .replace(/[^\w\s-]/g, ' ')
      .trim()

    // Construir búsqueda para Google Images
    const searchQuery = encodeURIComponent(`${cleanName} car`)

    // Hacer scraping simple de Google Images
    const googleUrl = `https://www.google.com/search?q=${searchQuery}&tbm=isch&tbs=isz:m`

    const response = await fetch(googleUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    })

    const html = await response.text()

    // Buscar URLs de imágenes en el HTML
    // Google Images suele tener las URLs en formato específico
    const imageUrlMatches = html.match(/"(https:\/\/[^"]*\.(?:jpg|jpeg|png|webp)[^"]*)"/gi)

    if (imageUrlMatches && imageUrlMatches.length > 0) {
      // Limpiar la primera URL encontrada
      let imageUrl = imageUrlMatches[0].replace(/"/g, '')

      // Filtrar URLs que no sean de Google (queremos las imágenes originales)
      const validImages = imageUrlMatches
        .map(url => url.replace(/"/g, ''))
        .filter(url =>
          !url.includes('google.com') &&
          !url.includes('gstatic.com') &&
          (url.includes('.jpg') || url.includes('.jpeg') || url.includes('.png') || url.includes('.webp'))
        )

      if (validImages.length > 0) {
        imageUrl = validImages[0]

        return NextResponse.json({
          success: true,
          imageUrl,
          source: 'google'
        })
      }
    }

    // Si no encuentra nada, intentar con SerpAPI alternativo (sin API key)
    // Usando un servicio público de imágenes de autos
    const unsplashResponse = await fetch(
      `https://source.unsplash.com/400x300/?${encodeURIComponent(cleanName + ' car')}`
    )

    if (unsplashResponse.ok) {
      return NextResponse.json({
        success: true,
        imageUrl: unsplashResponse.url,
        source: 'unsplash'
      })
    }

    // Fallback final: placeholder
    return NextResponse.json({
      success: true,
      imageUrl: `https://placehold.co/400x300/3b82f6/ffffff?text=${encodeURIComponent(cleanName)}`,
      source: 'placeholder'
    })

  } catch (error) {
    console.error('Error buscando imagen:', error)

    // Fallback con Unsplash como último recurso
    const cleanName = vehiculo
      .replace(/\d{2}-\d{2}/g, '')
      .replace(/\d{4}/g, '')
      .trim()

    try {
      const unsplashUrl = `https://source.unsplash.com/400x300/?${encodeURIComponent(cleanName + ' car')}`
      return NextResponse.json({
        success: true,
        imageUrl: unsplashUrl,
        source: 'unsplash-fallback'
      })
    } catch {
      return NextResponse.json({
        success: true,
        imageUrl: `https://placehold.co/400x300/3b82f6/ffffff?text=Auto`,
        source: 'placeholder'
      })
    }
  }
}
