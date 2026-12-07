import { NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { assertVehicleFree, contractNumberFor, isBookingMirror, lockVehicle } from '@/lib/fleet/availability'
import {
  FleetInputError,
  fleetBookingInclude,
  fleetError,
  optionalText,
  parseDate,
  parseInteger,
  parseMoney,
  requireAdmin,
  serializeBooking,
} from '@/lib/fleet/server'
import type { DepositStatusValue } from '@/lib/fleet/status'

const DEPOSIT_STATUSES: DepositStatusValue[] = ['NONE', 'PENDING', 'HELD', 'RELEASED', 'RETAINED']

type Action = 'update' | 'extend' | 'confirm' | 'pickup' | 'return' | 'payment' | 'cancel'

function depositStatus(value: unknown): DepositStatusValue | undefined {
  return DEPOSIT_STATUSES.includes(value as DepositStatusValue) ? (value as DepositStatusValue) : undefined
}

/**
 * PATCH /api/admin/fleet/bookings/:id  { action, ...champs }
 * Toutes les opérations du planning sur une réservation, contrôlées dans une transaction
 * qui verrouille le véhicule : aucune modification ne peut créer de chevauchement.
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin()
  if (denied) return denied

  try {
    const { id } = await params
    const body = await request.json()
    const action = body.action as Action

    const updated = await prisma.$transaction(async (tx) => {
      const current = await tx.booking.findUnique({ where: { id } })
      if (!current) throw new FleetInputError('Réservation introuvable')
      await lockVehicle(tx, current.vehicleId)

      const data: Prisma.BookingUncheckedUpdateInput = {}
      // Toute action de l'admin rend la réservation durable (une demande sans contrat expire)
      if (!current.contractNumber) data.contractNumber = contractNumberFor(current.id, current.startDate)
      let newStart = current.startDate
      let newEnd = current.endDate
      let newVehicleId = current.vehicleId

      switch (action) {
        case 'confirm': {
          if (current.status !== 'PENDING') throw new FleetInputError('Cette réservation est déjà confirmée')
          data.status = 'CONFIRMED'
          break
        }
        case 'extend': {
          newEnd = parseDate(body.endDate, 'La nouvelle date de retour')
          if (newEnd <= current.endDate) throw new FleetInputError('La nouvelle date de retour doit être après la date actuelle')
          data.endDate = newEnd
          const extra = parseMoney(body.extraPrice, 'Le supplément')
          if (extra) data.totalPrice = Number(current.totalPrice) + extra
          break
        }
        case 'pickup': {
          if (current.status === 'CANCELLED') throw new FleetInputError('Réservation annulée')
          if (current.actualPickupAt) throw new FleetInputError('Le départ est déjà enregistré')
          const at = body.at ? parseDate(body.at, "L'heure de départ") : new Date()
          data.actualPickupAt = at
          data.status = 'ACTIVE'
          data.mileageOut = parseInteger(body.mileage, 'Le kilométrage') ?? null
          const dep = depositStatus(body.depositStatus)
          if (dep) data.depositStatus = dep
          // Départ anticipé : le véhicule est occupé dès maintenant
          if (at < current.startDate) newStart = at
          break
        }
        case 'return': {
          if (current.actualReturnAt) throw new FleetInputError('Le retour est déjà enregistré')
          const at = body.at ? parseDate(body.at, "L'heure de retour") : new Date()
          data.actualReturnAt = at
          if (!current.actualPickupAt) data.actualPickupAt = current.startDate < at ? current.startDate : at
          data.status = 'COMPLETED'
          data.mileageIn = parseInteger(body.mileage, 'Le kilométrage') ?? null
          const dep = depositStatus(body.depositStatus)
          if (dep) data.depositStatus = dep
          break
        }
        case 'payment': {
          const paid = parseMoney(body.amountPaid, 'Le montant encaissé')
          if (paid !== undefined) data.amountPaid = paid
          const depAmount = parseMoney(body.depositAmount, 'La caution')
          if (body.depositAmount !== undefined) data.depositAmount = depAmount ?? null
          const dep = depositStatus(body.depositStatus)
          if (dep) data.depositStatus = dep
          break
        }
        case 'cancel': {
          if (current.actualPickupAt && !current.actualReturnAt) {
            throw new FleetInputError("Le véhicule est sorti : enregistrez d'abord son retour")
          }
          data.status = 'CANCELLED'
          break
        }
        case 'update': {
          if (body.vehicleId !== undefined) newVehicleId = String(body.vehicleId)
          if (body.startDate !== undefined) newStart = parseDate(body.startDate, 'La date de départ')
          if (body.endDate !== undefined) newEnd = parseDate(body.endDate, 'La date de retour')
          data.vehicleId = newVehicleId
          data.startDate = newStart
          data.endDate = newEnd
          const fields: [keyof Prisma.BookingUncheckedUpdateInput, unknown][] = [
            ['guestFirstName', body.firstName],
            ['guestLastName', body.lastName],
            ['guestEmail', body.email],
            ['guestPhone', body.phone],
            ['pickupLocation', body.pickupLocation],
            ['dropoffLocation', body.dropoffLocation],
            ['notes', body.notes],
          ]
          for (const [key, value] of fields) {
            const v = optionalText(value)
            if (v !== undefined) (data as Record<string, unknown>)[key] = v
          }
          const total = parseMoney(body.totalPrice, 'Le montant')
          if (total !== undefined) data.totalPrice = total
          const paid = parseMoney(body.amountPaid, 'Le montant encaissé')
          if (paid !== undefined) data.amountPaid = paid
          if (body.depositAmount !== undefined) data.depositAmount = parseMoney(body.depositAmount, 'La caution') ?? null
          const dep = depositStatus(body.depositStatus)
          if (dep) data.depositStatus = dep
          if (body.status === 'PENDING' || body.status === 'CONFIRMED') {
            if (!current.actualPickupAt) data.status = body.status
          }
          break
        }
        default:
          throw new FleetInputError('Action inconnue')
      }

      const datesChanged =
        newVehicleId !== current.vehicleId ||
        newStart.getTime() !== current.startDate.getTime() ||
        newEnd.getTime() !== current.endDate.getTime()

      if (datesChanged && action !== 'pickup') {
        if (newVehicleId !== current.vehicleId) await lockVehicle(tx, newVehicleId)
        await assertVehicleFree(tx, { vehicleId: newVehicleId, start: newStart, end: newEnd, excludeBookingId: id })
      }
      if (action === 'pickup' && newStart < current.startDate) {
        await assertVehicleFree(tx, { vehicleId: current.vehicleId, start: newStart, end: current.endDate, excludeBookingId: id })
      }

      // Garder en phase la période miroir créée par le paiement Stripe (checkout/finalize)
      if (action === 'cancel' || datesChanged || action === 'return') {
        const blocks = await tx.vehicleAvailability.findMany({
          where: { vehicleId: current.vehicleId, isAvailable: false, isFormalBooking: false },
        })
        const mirrors = blocks.filter((p) => isBookingMirror(p, [current]))
        for (const m of mirrors) {
          if (action === 'cancel' || action === 'return') {
            await tx.vehicleAvailability.delete({ where: { id: m.id } })
          } else {
            await tx.vehicleAvailability.update({
              where: { id: m.id },
              data: { vehicleId: newVehicleId, startDate: newStart, endDate: newEnd },
            })
          }
        }
      }

      return tx.booking.update({ where: { id }, data, include: fleetBookingInclude })
    })

    return NextResponse.json(serializeBooking(updated))
  } catch (err) {
    return fleetError(err, 'PATCH booking')
  }
}
