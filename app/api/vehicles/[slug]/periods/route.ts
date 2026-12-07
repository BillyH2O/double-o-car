import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

/**
 * GET /api/vehicles/:slugOrId/periods — dates occupées d'un véhicule pour le calendrier public
 * « Disponibilités ». Uniquement des dates : aucune donnée client.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params
    const vehicle = await prisma.vehicle.findFirst({
      where: { OR: [{ id: slug }, { slug }] },
      select: {
        bookings: {
          where: { status: { in: ['CONFIRMED', 'ACTIVE', 'COMPLETED'] } },
          select: { id: true, startDate: true, endDate: true, status: true },
        },
        availability: { select: { id: true, startDate: true, endDate: true, isAvailable: true } },
      },
    })
    if (!vehicle) return NextResponse.json({ error: 'Véhicule non trouvé' }, { status: 404 })
    return NextResponse.json({ bookings: vehicle.bookings, availability: vehicle.availability })
  } catch (error) {
    console.error('Erreur périodes publiques :', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
