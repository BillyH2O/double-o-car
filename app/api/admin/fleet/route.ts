import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { isBookingMirror } from '@/lib/fleet/availability'
import { fleetBookingInclude, fleetError, requireAdmin, serializeBooking } from '@/lib/fleet/server'
import {
  UPCOMING_WINDOW_MS,
  isLate,
  isLiveBooking,
  isPickedUp,
  isReturned,
  vehicleStateAt,
} from '@/lib/fleet/status'

export const dynamic = 'force-dynamic'

const DAY = 24 * 60 * 60 * 1000

function dateParam(value: string | null, fallback: number): number {
  if (!value) return fallback
  const n = new Date(value).getTime()
  return Number.isNaN(n) ? fallback : n
}

/**
 * GET /api/admin/fleet?from=&to=&dayStart=&dayEnd=
 * Tout ce dont le planning a besoin en un appel : véhicules et leur état actuel,
 * réservations et blocages de la période, indicateurs du jour.
 * dayStart / dayEnd : bornes du jour courant dans le fuseau de l'administrateur.
 */
export async function GET(request: Request) {
  const denied = await requireAdmin()
  if (denied) return denied

  try {
    const { searchParams } = new URL(request.url)
    const now = Date.now()
    const from = dateParam(searchParams.get('from'), now - 3 * DAY)
    const to = dateParam(searchParams.get('to'), now + 28 * DAY)
    const dayStart = dateParam(searchParams.get('dayStart'), new Date(new Date(now).setHours(0, 0, 0, 0)).getTime())
    const dayEnd = dateParam(searchParams.get('dayEnd'), dayStart + DAY)

    // Fenêtre élargie pour pouvoir calculer aussi l'état "maintenant" et les 7 prochains jours
    const qFrom = new Date(Math.min(from, dayStart))
    const qTo = new Date(Math.max(to, now + UPCOMING_WINDOW_MS, dayEnd))

    const [vehicles, bookingRows, blockRows] = await Promise.all([
      prisma.vehicle.findMany({
        orderBy: [{ brand: 'asc' }, { model: 'asc' }],
        select: {
          id: true,
          brand: true,
          model: true,
          year: true,
          image: true,
          licensePlate: true,
          category: true,
          agency: true,
          isAvailable: true,
          pricePerDay: true,
          fuelType: true,
          transmission: true,
        },
      }),
      prisma.booking.findMany({
        where: {
          status: { not: 'CANCELLED' },
          OR: [
            { startDate: { lt: qTo }, endDate: { gt: qFrom } },
            // Véhicule parti et jamais rendu : il reste sur le planning (retard) quelle que soit la période
            { actualPickupAt: { not: null }, actualReturnAt: null, status: { not: 'COMPLETED' } },
            { status: 'ACTIVE' },
            // Retour effectif dans la période (retour tardif d'une location plus ancienne)
            { actualReturnAt: { gte: qFrom, lt: qTo } },
          ],
        },
        include: fleetBookingInclude,
        orderBy: { startDate: 'asc' },
      }),
      prisma.vehicleAvailability.findMany({
        where: { isAvailable: false, startDate: { lt: qTo }, endDate: { gt: qFrom } },
        orderBy: { startDate: 'asc' },
      }),
    ])

    const bookings = bookingRows.map(serializeBooking).filter((b) => isLiveBooking(b, now))
    const blocks = blockRows
      .filter((p) => !isBookingMirror(p, bookingRows))
      .map((p) => ({
        id: p.id,
        vehicleId: p.vehicleId,
        startDate: p.startDate.toISOString(),
        endDate: p.endDate.toISOString(),
        reason: p.reason,
        isFormalBooking: p.isFormalBooking,
      }))

    const byVehicle = <T extends { vehicleId: string }>(list: T[]) => {
      const map = new Map<string, T[]>()
      for (const item of list) {
        const arr = map.get(item.vehicleId) ?? []
        arr.push(item)
        map.set(item.vehicleId, arr)
      }
      return map
    }
    const bookingsByVehicle = byVehicle(bookings)
    const blocksByVehicle = byVehicle(blocks)

    const fleet = vehicles.map((v) => ({
      ...v,
      pricePerDay: Number(v.pricePerDay),
      state: vehicleStateAt(v, bookingsByVehicle.get(v.id) ?? [], blocksByVehicle.get(v.id) ?? [], now),
    }))

    const count = (tone: string) => fleet.filter((v) => v.state.tone === tone).length
    const inDay = (iso: string | null) => {
      if (!iso) return false
      const n = new Date(iso).getTime()
      return n >= dayStart && n < dayEnd
    }

    // Départs du jour : prévus aujourd'hui (pas encore partis) + partis aujourd'hui
    const departures = bookings.filter((b) =>
      b.actualPickupAt ? inDay(b.actualPickupAt) : !isPickedUp(b) && inDay(b.startDate)
    )
    // Retours du jour : attendus aujourd'hui (pas encore rendus) + rendus aujourd'hui
    const returns = bookings.filter((b) =>
      b.actualReturnAt ? inDay(b.actualReturnAt) : !isReturned(b) && inDay(b.endDate)
    )

    const kpis = {
      total: fleet.length,
      available: count('available'),
      rented: count('rented') + count('late'),
      upcoming: count('upcoming'),
      blocked: count('blocked'),
      late: bookings.filter((b) => isLate(b, now)).length,
      departuresToday: departures.length,
      departuresDone: departures.filter((b) => b.actualPickupAt).length,
      returnsToday: returns.length,
      returnsDone: returns.filter((b) => b.actualReturnAt).length,
      pendingConfirmation: bookings.filter((b) => b.status === 'PENDING' && new Date(b.endDate).getTime() > now).length,
      todayDepartureIds: departures.map((b) => b.id),
      todayReturnIds: returns.map((b) => b.id),
    }

    const distinct = (values: (string | null)[]) =>
      [...new Set(values.filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b, 'fr'))

    return NextResponse.json({
      now: new Date(now).toISOString(),
      range: { from: new Date(from).toISOString(), to: new Date(to).toISOString() },
      vehicles: fleet,
      bookings,
      blocks,
      kpis,
      options: {
        categories: distinct(vehicles.map((v) => v.category)),
        agencies: distinct(vehicles.map((v) => v.agency)),
      },
    })
  } catch (err) {
    return fleetError(err, 'GET fleet')
  }
}
