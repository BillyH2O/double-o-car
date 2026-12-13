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
      // Mois en cours : du 1er au dernier jour du mois
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999)
      break
    case 'lastmonth':
      // Mois précédent : du 1er au dernier jour du mois précédent
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0)
      endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999)
      break
    case '3months':
      // 3 derniers mois : du 1er jour il y a 3 mois jusqu'à aujourd'hui
      startDate = new Date(now.getFullYear(), now.getMonth() - 3, 1, 0, 0, 0, 0)
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)
      break
    case '6months':
      // 6 derniers mois : du 1er jour il y a 6 mois jusqu'à aujourd'hui
      startDate = new Date(now.getFullYear(), now.getMonth() - 6, 1, 0, 0, 0, 0)
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)
      break
    case '1year':
      // 1 an : du 1er jour il y a 1 an jusqu'à aujourd'hui
      startDate = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate(), 0, 0, 0, 0)
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)
      break
    case 'nextmonth':
      // Mois prochain : du 1er au dernier jour du mois prochain
      startDate = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0)
      endDate = new Date(now.getFullYear(), now.getMonth() + 2, 0, 23, 59, 59, 999)
      break
    case 'next3months':
      // 3 prochains mois : d'aujourd'hui jusqu'au dernier jour dans 3 mois
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
      endDate = new Date(now.getFullYear(), now.getMonth() + 3, 0, 23, 59, 59, 999)
      break
    case 'next6months':
      // 6 prochains mois : d'aujourd'hui jusqu'au dernier jour dans 6 mois
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
      endDate = new Date(now.getFullYear(), now.getMonth() + 6, 0, 23, 59, 59, 999)
      break
    case 'next1year':
      // 1 prochaine année : d'aujourd'hui jusqu'à dans 1 an
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
      endDate = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate(), 23, 59, 59, 999)
      break
    default:
      // Par défaut : mois en cours
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999)
  }
  
  return { startDate, endDate }
}

const REVENUE_STATUSES = ['CONFIRMED', 'ACTIVE', 'COMPLETED']

// GET - Statistiques d'un véhicule pour une période donnée
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const period = (searchParams.get('period') || 'currentmonth') as StatsPeriod
    const year = searchParams.get('year')
    const month = searchParams.get('month') // Optionnel : mode mensuel du calendrier

    let startDate: Date
    let endDate: Date
    if (year && month !== null) {
      const yearNum = parseInt(year, 10)
      const monthNum = parseInt(month, 10)
      startDate = new Date(yearNum, monthNum, 1, 0, 0, 0, 0)
      endDate = new Date(yearNum, monthNum + 1, 0, 23, 59, 59, 999)
    } else {
      ;({ startDate, endDate } = getPeriodDates(period))
    }
    // Fin exclusive : 31/12 23:59:59.999 -> 01/01 00:00
    const periodEnd = new Date(endDate.getTime() + 1)
    const totalDays = Math.round((periodEnd.getTime() - startDate.getTime()) / DAY_MS)

    const vehicle = await prisma.vehicle.findUnique({ where: { id }, select: { pricePerDay: true } })
    if (!vehicle) {
      return NextResponse.json({ error: 'Véhicule non trouvé' }, { status: 404 })
    }
    const pricePerDay = Number(vehicle.pricePerDay)

    const [bookings, formalBlocks] = await Promise.all([
      prisma.booking.findMany({
        where: {
          vehicleId: id,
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
          vehicleId: id,
          isAvailable: false,
          isFormalBooking: true,
          startDate: { lt: periodEnd },
          endDate: { gt: startDate },
        },
        select: { vehicleId: true, startDate: true, endDate: true, isFormalBooking: true },
      }),
    ])

    const bookedDays = bookedDaysByVehicle([id], bookings, formalBlocks, startDate, periodEnd).get(id) ?? 0
    const fillRate = totalDays > 0 ? Math.min(100, (bookedDays / totalDays) * 100) : 0

    let revenue = 0
    for (const b of bookings) {
      if (!REVENUE_STATUSES.includes(b.status)) continue
      revenue += Number(b.totalPrice) * shareInPeriod(b.startDate.getTime(), b.endDate.getTime(), startDate, periodEnd)
    }
    for (const p of formalBlocks) {
      const s = Math.max(p.startDate.getTime(), startDate.getTime())
      const e = Math.min(p.endDate.getTime(), periodEnd.getTime())
      if (e > s) revenue += pricePerDay * Math.ceil((e - s) / DAY_MS)
    }

    return NextResponse.json({
      period: year && month !== null ? undefined : period,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      totalDays,
      bookedDays: round1(bookedDays),
      availableDays: round1(totalDays - bookedDays),
      fillRate: round2(fillRate),
      revenue: round2(revenue),
      ...(year && month !== null ? { year: parseInt(year, 10), month: parseInt(month, 10) } : {}),
    })
  } catch (error) {
    console.error('Erreur lors du calcul des statistiques:', error)
    return NextResponse.json(
      { error: 'Erreur serveur lors du calcul des statistiques' },
      { status: 500 }
    )
  }
}
