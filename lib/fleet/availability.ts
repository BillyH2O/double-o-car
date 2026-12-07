import type { Prisma, PrismaClient } from '@prisma/client'
import {
  effectiveEnd,
  effectiveStart,
  isLate,
  isLiveBooking,
  overlaps,
  type FleetBookingLike,
} from './status'

type Db = PrismaClient | Prisma.TransactionClient

/** Tant qu'un véhicule en retard n'est pas rendu, il n'est pas proposé avant 24 h. */
const LATE_HOLD_MS = 24 * 60 * 60 * 1000

export class FleetConflictError extends Error {
  status = 409
  constructor(message: string) {
    super(message)
    this.name = 'FleetConflictError'
  }
}

/**
 * Période d'indisponibilité créée automatiquement par /api/checkout/finalize
 * pour refléter une réservation Stripe : ce n'est pas un blocage à part entière.
 */
export function isBookingMirror(
  block: { vehicleId: string; startDate: Date | string; endDate: Date | string; reason?: string | null; isFormalBooking?: boolean },
  bookings: { id: string; vehicleId: string; startDate: Date | string; endDate: Date | string }[]
): boolean {
  if (block.isFormalBooking) return false
  const s = new Date(block.startDate).getTime()
  const e = new Date(block.endDate).getTime()
  return bookings.some(
    (b) =>
      b.vehicleId === block.vehicleId &&
      ((block.reason ?? '').includes(`#${b.id.substring(0, 8)}`) ||
        (new Date(b.startDate).getTime() === s && new Date(b.endDate).getTime() === e))
  )
}

/**
 * Sérialise les écritures sur un même véhicule pendant la transaction en cours :
 * deux réservations simultanées ne peuvent pas passer toutes les deux le contrôle.
 */
export async function lockVehicle(tx: Prisma.TransactionClient, vehicleId: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${vehicleId}))`
}

export interface FreeCheck {
  vehicleId: string
  start: Date
  end: Date
  /** Réservation modifiée : elle ne se gêne pas elle-même (ni sa période miroir). */
  excludeBookingId?: string
  /** Période modifiée. */
  excludeBlockId?: string
}

/**
 * Lève FleetConflictError si le véhicule est déjà pris sur [start, end).
 * Tient compte des départs et retours effectifs : un véhicule en retard reste occupé,
 * un véhicule rendu en avance est libéré.
 */
export async function assertVehicleFree(db: Db, check: FreeCheck): Promise<void> {
  const { vehicleId, start, end, excludeBookingId, excludeBlockId } = check
  if (!(start < end)) throw new FleetConflictError('La date de retour doit être postérieure à la date de départ')

  const now = Date.now()
  const [bookings, blocks] = await Promise.all([
    db.booking.findMany({
      where: { vehicleId, status: { not: 'CANCELLED' } },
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
        guestFirstName: true,
        guestLastName: true,
      },
    }),
    db.vehicleAvailability.findMany({
      where: { vehicleId, isAvailable: false },
    }),
  ])

  const s = start.getTime()
  const e = end.getTime()

  const clash = bookings.find((b) => {
    if (b.id === excludeBookingId) return false
    const like = b as FleetBookingLike
    if (!isLiveBooking(like, now)) return false
    // Véhicule en retard : on ignore quand il reviendra, il reste bloqué au moins 24 h de plus
    const end = isLate(like, now) ? Math.max(effectiveEnd(like, now), now + LATE_HOLD_MS) : effectiveEnd(like, now)
    return overlaps(s, e, effectiveStart(like), end)
  })
  if (clash) {
    const who = [clash.guestFirstName, clash.guestLastName].filter(Boolean).join(' ') || 'un client'
    const from = clash.startDate.toLocaleDateString('fr-FR')
    const to = clash.endDate.toLocaleDateString('fr-FR')
    throw new FleetConflictError(`Ce véhicule est déjà réservé par ${who} du ${from} au ${to}.`)
  }

  const excluded = excludeBookingId ? bookings.filter((b) => b.id === excludeBookingId) : []
  const block = blocks.find((p) => {
    if (p.id === excludeBlockId) return false
    if (isBookingMirror(p, bookings)) return false
    if (excluded.length && isBookingMirror(p, excluded)) return false
    return overlaps(s, e, p.startDate.getTime(), p.endDate.getTime())
  })
  if (block) {
    throw new FleetConflictError(
      `Ce véhicule est indisponible du ${block.startDate.toLocaleDateString('fr-FR')} au ${block.endDate.toLocaleDateString('fr-FR')}${block.reason ? ` (${block.reason})` : ''}.`
    )
  }
}

/** Vérifie la disponibilité sans écrire (pour le site public). */
export async function isVehicleFree(db: Db, check: FreeCheck): Promise<{ available: boolean; reason?: string }> {
  try {
    await assertVehicleFree(db, check)
    return { available: true }
  } catch (err) {
    if (err instanceof FleetConflictError) return { available: false, reason: err.message }
    throw err
  }
}

/** Numéro de contrat lisible : DOC-2026-AB12CD. */
export function contractNumberFor(bookingId: string, start: Date): string {
  return `DOC-${start.getFullYear()}-${bookingId.slice(-6).toUpperCase()}`
}
