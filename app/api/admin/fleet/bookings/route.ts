import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { assertVehicleFree, contractNumberFor, lockVehicle } from '@/lib/fleet/availability'
import {
  FleetInputError,
  fleetBookingInclude,
  fleetError,
  optionalText,
  parseDate,
  parseMoney,
  requireAdmin,
  serializeBooking,
} from '@/lib/fleet/server'
import type { DepositStatusValue } from '@/lib/fleet/status'

const DEPOSIT_STATUSES: DepositStatusValue[] = ['NONE', 'PENDING', 'HELD', 'RELEASED', 'RETAINED']

/** POST /api/admin/fleet/bookings — réservation saisie depuis le planning (agence, téléphone, WhatsApp…). */
export async function POST(request: Request) {
  const denied = await requireAdmin()
  if (denied) return denied

  try {
    const body = await request.json()
    const vehicleId = String(body.vehicleId ?? '')
    if (!vehicleId) throw new FleetInputError('Choisissez un véhicule')
    const start = parseDate(body.startDate, 'La date de départ')
    const end = parseDate(body.endDate, 'La date de retour')
    const firstName = optionalText(body.firstName)
    const lastName = optionalText(body.lastName)
    if (!firstName && !lastName) throw new FleetInputError('Le nom du client est requis')

    const status = body.status === 'PENDING' ? 'PENDING' : 'CONFIRMED'
    const depositStatus: DepositStatusValue = DEPOSIT_STATUSES.includes(body.depositStatus) ? body.depositStatus : 'NONE'

    const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId }, select: { pricePerDay: true } })
    if (!vehicle) throw new FleetInputError('Véhicule introuvable')

    const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86_400_000))
    const totalPrice = parseMoney(body.totalPrice, 'Le montant') ?? Number(vehicle.pricePerDay) * days
    const amountPaid = parseMoney(body.amountPaid, 'Le montant encaissé') ?? 0

    const booking = await prisma.$transaction(async (tx) => {
      await lockVehicle(tx, vehicleId)
      await assertVehicleFree(tx, { vehicleId, start, end })
      const created = await tx.booking.create({
        data: {
          vehicleId,
          startDate: start,
          endDate: end,
          status,
          totalPrice,
          amountPaid,
          depositAmount: parseMoney(body.depositAmount, 'La caution') ?? null,
          depositStatus,
          guestFirstName: firstName ?? null,
          guestLastName: lastName ?? null,
          guestEmail: optionalText(body.email) ?? null,
          guestPhone: optionalText(body.phone) ?? null,
          pickupLocation: optionalText(body.pickupLocation) ?? null,
          dropoffLocation: optionalText(body.dropoffLocation) ?? null,
          notes: optionalText(body.notes) ?? null,
        },
      })
      return tx.booking.update({
        where: { id: created.id },
        data: { contractNumber: contractNumberFor(created.id, start) },
        include: fleetBookingInclude,
      })
    })

    return NextResponse.json(serializeBooking(booking), { status: 201 })
  } catch (err) {
    return fleetError(err, 'POST booking')
  }
}
