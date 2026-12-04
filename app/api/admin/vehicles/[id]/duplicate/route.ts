import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateSlug } from '@/lib/utils/slug'

/**
 * POST /api/admin/vehicles/:id/duplicate
 * Crée une copie du véhicule : mêmes caractéristiques, prix, photos, description et traductions.
 * L'immatriculation n'est pas copiée (une copie = une autre voiture), ni les réservations et le planning.
 * Protégée par le middleware admin comme toutes les routes /api/admin.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const source = await prisma.vehicle.findUnique({ where: { id }, include: { translations: true } })
    if (!source) {
      return NextResponse.json({ error: 'Véhicule introuvable' }, { status: 404 })
    }

    const base = generateSlug(source.brand, source.model, source.year, source.transmission, source.fuelType)
    let slug = base
    for (let n = 2; await prisma.vehicle.findUnique({ where: { slug }, select: { id: true } }); n++) {
      slug = `${base}-${n}`
    }

    const copy = await prisma.vehicle.create({
      data: {
        slug,
        brand: source.brand,
        brandId: source.brandId,
        model: source.model,
        year: source.year,
        pricePerDay: source.pricePerDay,
        pricePerWeek: source.pricePerWeek,
        pricePerMonth: source.pricePerMonth,
        fuelType: source.fuelType,
        transmission: source.transmission,
        seats: source.seats,
        doors: source.doors,
        image: source.image,
        images: source.images,
        bio: source.bio,
        features: source.features,
        isAvailable: source.isAvailable,
        category: source.category,
        agency: source.agency,
        licensePlate: null,
        translations: {
          create: source.translations.map((t) => ({ locale: t.locale, bio: t.bio, features: t.features })),
        },
      },
      include: { translations: true },
    })

    return NextResponse.json(copy, { status: 201 })
  } catch (error) {
    console.error('Erreur lors de la duplication du véhicule:', error)
    return NextResponse.json({ error: 'Erreur serveur lors de la duplication' }, { status: 500 })
  }
}
