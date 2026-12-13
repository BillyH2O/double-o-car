import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { isVehicleFree } from '@/lib/fleet/availability'
import { fleetError, parseDate, requireAdmin } from '@/lib/fleet/server'

/**
 * GET /api/admin/fleet/availability?start=…&end=…[&excludeBookingId=…]
 * Disponibilité de chaque véhicule du parc sur une période : le formulaire de réservation
 * ne propose ainsi que les véhicules libres. Même contrôle que l'enregistrement (assertVehicleFree).
 */
export async function GET(request: Request) {
  const denied = await requireAdmin()
  if (denied) return denied

  try {
    const { searchParams } = new URL(request.url)
    const start = parseDate(searchParams.get('start'), 'La date de départ')
    const end = parseDate(searchParams.get('end'), 'La date de retour')
    const excludeBookingId = searchParams.get('excludeBookingId') || undefined

    const vehicles = await prisma.vehicle.findMany({ select: { id: true } })
    const results = await Promise.all(
      vehicles.map(async (v) => {
        const r = await isVehicleFree(prisma, { vehicleId: v.id, start, end, excludeBookingId })
        return [v.id, r] as const
      })
    )
    return NextResponse.json({ vehicles: Object.fromEntries(results) })
  } catch (err) {
    return fleetError(err, 'GET availability')
  }
}
