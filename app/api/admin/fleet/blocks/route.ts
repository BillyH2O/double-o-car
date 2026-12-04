import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { assertVehicleFree, lockVehicle } from '@/lib/fleet/availability'
import { FleetInputError, fleetError, optionalText, parseDate, requireAdmin } from '@/lib/fleet/server'

/** POST /api/admin/fleet/blocks — immobiliser un véhicule (maintenance, sinistre, contrôle…). */
export async function POST(request: Request) {
  const denied = await requireAdmin()
  if (denied) return denied

  try {
    const body = await request.json()
    const vehicleId = String(body.vehicleId ?? '')
    if (!vehicleId) throw new FleetInputError('Choisissez un véhicule')
    const start = parseDate(body.startDate, 'La date de début')
    const end = parseDate(body.endDate, 'La date de fin')

    const block = await prisma.$transaction(async (tx) => {
      await lockVehicle(tx, vehicleId)
      await assertVehicleFree(tx, { vehicleId, start, end })
      return tx.vehicleAvailability.create({
        data: {
          vehicleId,
          startDate: start,
          endDate: end,
          isAvailable: false,
          isFormalBooking: false,
          reason: optionalText(body.reason) ?? 'Maintenance',
        },
      })
    })

    return NextResponse.json(block, { status: 201 })
  } catch (err) {
    return fleetError(err, 'POST block')
  }
}
