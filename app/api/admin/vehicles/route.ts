import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateSlug } from '@/lib/utils/slug'
import { findPlateOwner, normalizePlate, plateTakenMessage } from '@/lib/vehiclePlate'

// GET - Récupérer tous les véhicules
export async function GET() {
  try {
    const vehicles = await prisma.vehicle.findMany({
      include: {
        translations: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return NextResponse.json(vehicles)
  } catch (error) {
    console.error('Erreur lors de la récupération des véhicules:', error)
    return NextResponse.json(
      { error: 'Erreur serveur lors de la récupération des véhicules' },
      { status: 500 }
    )
  }
}

// POST - Créer un nouveau véhicule
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      brand,
      model,
      year,
      pricePerDay,
      pricePerWeek,
      pricePerMonth,
      fuelType,
      transmission,
      seats,
      doors,
      image,
      images,
      bio,
      features,
      isAvailable,
      translations,
    } = body
    const licensePlate = normalizePlate(body.licensePlate)

    // Validation des champs requis
    if (!brand || !model || !year || !pricePerDay || !fuelType || !transmission || !seats || !doors || !image) {
      return NextResponse.json(
        { error: 'Champs requis manquants' },
        { status: 400 }
      )
    }

    if (licensePlate) {
      const owner = await findPlateOwner(licensePlate)
      if (owner) {
        return NextResponse.json({ error: plateTakenMessage(owner) }, { status: 409 })
      }
    }

    // Générer le slug
    const slug = generateSlug(brand, model, year, transmission, fuelType)

    // Trouver ou créer la marque
    let brandId: string | null = null
    if (brand) {
      const existingBrand = await prisma.brand.findUnique({
        where: { name: brand },
      })
      
      if (existingBrand) {
        brandId = existingBrand.id
      }
    }

    // Vérifier si le slug existe déjà
    const existingVehicle = await prisma.vehicle.findUnique({
      where: { slug },
    })

    if (existingVehicle) {
      // Ajouter un suffixe si le slug existe déjà
      const timestamp = Date.now()
      const uniqueSlug = `${slug}-${timestamp}`
      
      const vehicle = await prisma.vehicle.create({
        data: {
          brand,
          brandId,
          model,
          year: parseInt(year),
          pricePerDay: parseFloat(pricePerDay),
          pricePerWeek: pricePerWeek ? parseFloat(pricePerWeek) : null,
          pricePerMonth: pricePerMonth ? parseFloat(pricePerMonth) : null,
          fuelType: fuelType.toUpperCase(),
          transmission: transmission.toUpperCase(),
          seats: parseInt(seats),
          doors: parseInt(doors),
          image,
          images: images || [],
          bio: bio || null,
          features: features || [],
          isAvailable: isAvailable !== undefined ? isAvailable : true,
          licensePlate,
          slug: uniqueSlug,
        },
      })

      // Créer les traductions si fournies
      if (translations && Array.isArray(translations)) {
        for (const translation of translations) {
          if (translation.locale && (translation.bio || translation.features)) {
            await prisma.vehicleTranslation.create({
              data: {
                vehicleId: vehicle.id,
                locale: translation.locale,
                bio: translation.bio || null,
                features: translation.features || [],
              },
            })
          }
        }
      }

      // Récupérer le véhicule avec ses traductions
      const vehicleWithTranslations = await prisma.vehicle.findUnique({
        where: { id: vehicle.id },
        include: {
          translations: true,
        },
      })

      return NextResponse.json(vehicleWithTranslations, { status: 201 })
    }

    const vehicle = await prisma.vehicle.create({
      data: {
        brand,
        brandId,
        model,
        year: parseInt(year),
        pricePerDay: parseFloat(pricePerDay),
        pricePerWeek: pricePerWeek ? parseFloat(pricePerWeek) : null,
        pricePerMonth: pricePerMonth ? parseFloat(pricePerMonth) : null,
        fuelType: fuelType.toUpperCase(),
        transmission: transmission.toUpperCase(),
        seats: parseInt(seats),
        doors: parseInt(doors),
        image,
        images: images || [],
        bio: bio || null,
        features: features || [],
        isAvailable: isAvailable !== undefined ? isAvailable : true,
        licensePlate,
        slug,
      },
    })

    // Créer les traductions si fournies
    if (translations && Array.isArray(translations)) {
      for (const translation of translations) {
        if (translation.locale && (translation.bio || translation.features)) {
          await prisma.vehicleTranslation.create({
            data: {
              vehicleId: vehicle.id,
              locale: translation.locale,
              bio: translation.bio || null,
              features: translation.features || [],
            },
          })
        }
      }
    }

    // Récupérer le véhicule avec ses traductions
    const vehicleWithTranslations = await prisma.vehicle.findUnique({
      where: { id: vehicle.id },
      include: {
        translations: true,
      },
    })

    return NextResponse.json(vehicleWithTranslations, { status: 201 })
  } catch (error) {
    console.error('Erreur lors de la création du véhicule:', error)
    return NextResponse.json(
      { error: `Erreur serveur: ${error instanceof Error ? error.message : 'Erreur inconnue'}` },
      { status: 500 }
    )
  }
}

