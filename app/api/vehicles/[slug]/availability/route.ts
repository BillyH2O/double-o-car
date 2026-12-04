import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { isVehicleFree } from '@/lib/fleet/availability'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: 'Missing startDate or endDate', available: false },
        { status: 400 }
      )
    }

    // Récupérer le véhicule avec ses relations
    const vehicle = await prisma.vehicle.findUnique({
      where: { slug },
      select: { id: true, isAvailable: true },
    })

    if (!vehicle) {
      return NextResponse.json(
        { error: 'Vehicle not found', available: false },
        { status: 404 }
      )
    }

    // Vérifier la disponibilité générale
    if (!vehicle.isAvailable) {
      return NextResponse.json({
        available: false,
        reason: 'Véhicule actuellement indisponible',
      })
    }

    const start = new Date(startDate)
    const end = new Date(endDate)

    // Même contrôle que le planning admin et le paiement : réservations confirmées, en cours,
    // en attente, retards (véhicule pas encore rendu) et immobilisations.
    const check = await isVehicleFree(prisma, { vehicleId: vehicle.id, start, end })
    if (!check.available) {
      return NextResponse.json({
        available: false,
        reason: check.reason?.startsWith('Ce véhicule est indisponible')
          ? 'Véhicule indisponible pour cette période'
          : 'Véhicule déjà réservé pour cette période',
      })
    }

    return NextResponse.json({
      available: true,
    })
  } catch (error) {
    console.error('Erreur lors de la vérification de disponibilité:', error)
    return NextResponse.json(
      { error: 'Erreur serveur', available: false },
      { status: 500 }
    )
  }
}





