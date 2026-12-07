import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { isBookingMirror } from '@/lib/fleet/availability'
import { requireAdmin } from '@/lib/fleet/server'
import { computeAnalytics, isAnalyticsRange, type AnalyticsRange } from '@/lib/analytics/compute'

export const dynamic = 'force-dynamic'

/**
 * GET /api/admin/analytics?range=30d&tz=-60
 * range : 7d | 30d | 90d | 12m | ytd | AAAA-MM (un mois précis)
 * tz : décalage du fuseau de l'administrateur en minutes (Date#getTimezoneOffset)
 */
export async function GET(request: Request) {
  const denied = await requireAdmin()
  if (denied) return denied

  try {
    const { searchParams } = new URL(request.url)
    const rangeParam = searchParams.get('range')
    const range: AnalyticsRange = isAnalyticsRange(rangeParam) ? rangeParam : '30d'
    const tz = Number(searchParams.get('tz'))
    const tzOffsetMin = Number.isFinite(tz) && Math.abs(tz) <= 14 * 60 ? tz : 0

    const [vehicles, bookings, blocks] = await Promise.all([
      prisma.vehicle.findMany({
        select: { id: true, brand: true, model: true, licensePlate: true, category: true, createdAt: true },
      }),
      prisma.booking.findMany({
        select: {
          id: true,
          vehicleId: true,
          startDate: true,
          endDate: true,
          status: true,
          actualPickupAt: true,
          actualReturnAt: true,
          contractNumber: true,
          stripeCheckoutSessionId: true,
          createdAt: true,
          totalPrice: true,
          amountPaid: true,
          pickupLocation: true,
          guestEmail: true,
          user: { select: { email: true } },
        },
      }),
      prisma.vehicleAvailability.findMany({
        where: { isAvailable: false },
        select: { id: true, vehicleId: true, startDate: true, endDate: true, reason: true, isFormalBooking: true },
      }),
    ])

    const result = computeAnalytics({
      range,
      now: Date.now(),
      tzOffsetMin,
      vehicles: vehicles.map((v) => ({
        id: v.id,
        label: `${v.brand} ${v.model}`,
        licensePlate: v.licensePlate,
        category: v.category,
        createdAt: v.createdAt,
      })),
      bookings: bookings.map((b) => ({
        ...b,
        totalPrice: Number(b.totalPrice),
        amountPaid: Number(b.amountPaid),
        email: b.guestEmail ?? b.user?.email ?? null,
      })),
      blocks: blocks.map((p) => ({
        id: p.id,
        vehicleId: p.vehicleId,
        startDate: p.startDate,
        endDate: p.endDate,
        isFormalBooking: p.isFormalBooking,
        mirror: isBookingMirror(p, bookings),
      })),
    })

    return NextResponse.json(result)
  } catch (err) {
    console.error('Erreur /api/admin/analytics :', err)
    return NextResponse.json({ error: 'Impossible de calculer les statistiques' }, { status: 500 })
  }
}
