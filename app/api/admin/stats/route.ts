import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { DAY_MS, bookedDaysByVehicle, round1, round2, shareInPeriod } from '@/lib/analytics/occupancy'

type StatsPeriod = 
  | 'currentmonth' 
  | 'lastmonth' 
  | '3months' 
  | '6months' 
  | '1year'
  | 'nextmonth'
  | 'next3months'
  | 'next6months'
  | 'next1year'

function getPeriodDates(period: StatsPeriod): { startDate: Date; endDate: Date } {
  const now = new Date()
  
  let startDate: Date
  let endDate: Date
  
  switch (period) {
    case 'currentmonth':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999)
      break
    case 'lastmonth':
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0)
      endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999)
      break
    case '3months':
      startDate = new Date(now.getFullYear(), now.getMonth() - 3, 1, 0, 0, 0, 0)
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)
      break
    case '6months':
      startDate = new Date(now.getFullYear(), now.getMonth() - 6, 1, 0, 0, 0, 0)
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)
      break
    case '1year':
      startDate = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate(), 0, 0, 0, 0)
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)
      break
    case 'nextmonth':
      startDate = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0)
      endDate = new Date(now.getFullYear(), now.getMonth() + 2, 0, 23, 59, 59, 999)
      break
    case 'next3months':
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
      endDate = new Date(now.getFullYear(), now.getMonth() + 3, 0, 23, 59, 59, 999)
      break
    case 'next6months':
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
      endDate = new Date(now.getFullYear(), now.getMonth() + 6, 0, 23, 59, 59, 999)
      break
    case 'next1year':
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
      endDate = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate(), 23, 59, 59, 999)
      break
    default:
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999)
  }
  
  return { startDate, endDate }
}

const REVENUE_STATUSES = ['CONFIRMED', 'ACTIVE', 'COMPLETED']

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const period = (searchParams.get('period') || 'currentmonth') as StatsPeriod

    const { startDate, endDate } = getPeriodDates(period)
    // Fin exclusive : 31/12 23:59:59.999 -> 01/01 00:00
    const periodEnd = new Date(endDate.getTime() + 1)
    const totalDays = Math.round((periodEnd.getTime() - startDate.getTime()) / DAY_MS)

    const vehicles = await prisma.vehicle.findMany({
      where: { isAvailable: true },
      select: { id: true, pricePerDay: true },
    })

    if (vehicles.length === 0) {
      return NextResponse.json({
        period,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        totalDays: 0,
        totalVehicles: 0,
        totalVehicleDays: 0,
        bookedDays: 0,
        availableDays: 0,
        fillRate: 0,
        revenue: 0,
      })
    }

    const vehicleIds = vehicles.map((v) => v.id)
    const totalVehicleDays = vehicles.length * totalDays

    // Large : un départ effectif anticipé ou un retard peut déborder des dates prévues
    const [bookings, formalBlocks] = await Promise.all([
      prisma.booking.findMany({
        where: {
          vehicleId: { in: vehicleIds },
          status: { not: 'CANCELLED' },
          OR: [
            { startDate: { lt: periodEnd }, endDate: { gt: startDate } },
            { actualPickupAt: { not: null }, actualReturnAt: null },
          ],
        },
        select: {
          id: true,
          vehicleId: true,
          startDate: true,
          endDate: true,
          status: true,
          actualPickupAt: true,
          actualReturnAt: true,
          stripeCheckoutSessionId: true,
          contractNumber: true,
          createdAt: true,
          totalPrice: true,
        },
      }),
      prisma.vehicleAvailability.findMany({
        where: {
          vehicleId: { in: vehicleIds },
          isAvailable: false,
          isFormalBooking: true,
          startDate: { lt: periodEnd },
          endDate: { gt: startDate },
        },
        select: { vehicleId: true, startDate: true, endDate: true, isFormalBooking: true },
      }),
    ])

    const booked = bookedDaysByVehicle(vehicleIds, bookings, formalBlocks, startDate, periodEnd)
    const totalBookedDays = [...booked.values()].reduce((a, b) => a + b, 0)

    // CA : prix convenu réparti au prorata de la durée prévue comprise dans la période
    let totalRevenue = 0
    for (const b of bookings) {
      if (!REVENUE_STATUSES.includes(b.status)) continue
      totalRevenue += Number(b.totalPrice) * shareInPeriod(b.startDate.getTime(), b.endDate.getTime(), startDate, periodEnd)
    }
    const priceOf = new Map(vehicles.map((v) => [v.id, Number(v.pricePerDay)]))
    for (const p of formalBlocks) {
      const s = Math.max(p.startDate.getTime(), startDate.getTime())
      const e = Math.min(p.endDate.getTime(), periodEnd.getTime())
      if (e > s) totalRevenue += (priceOf.get(p.vehicleId) ?? 0) * Math.ceil((e - s) / DAY_MS)
    }

    const fillRate = totalVehicleDays > 0 ? (totalBookedDays / totalVehicleDays) * 100 : 0

    return NextResponse.json({
      period,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      totalDays,
      totalVehicles: vehicles.length,
      totalVehicleDays,
      bookedDays: round1(totalBookedDays),
      availableDays: round1(totalVehicleDays - totalBookedDays),
      fillRate: round2(fillRate),
      revenue: round2(totalRevenue),
    })
  } catch (error) {
    console.error('Erreur lors du calcul des statistiques globales:', error)
    return NextResponse.json(
      { error: 'Erreur serveur lors du calcul des statistiques globales' },
      { status: 500 }
    )
  }
}
