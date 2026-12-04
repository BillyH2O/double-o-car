import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { FleetConflictError } from './availability'
import { ADMIN_COOKIE, verifyAdminSession } from '@/lib/adminSession'

/**
 * Les routes du planning ne répondent qu'à un administrateur connecté.
 * Le middleware filtre déjà /api/admin ; ce second contrôle protège si la route est déplacée.
 */
export async function requireAdmin(): Promise<NextResponse | null> {
  const store = await cookies()
  if (await verifyAdminSession(store.get(ADMIN_COOKIE)?.value)) return null
  return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
}

export function fleetError(err: unknown, context: string): NextResponse {
  if (err instanceof FleetConflictError) {
    return NextResponse.json({ error: err.message }, { status: 409 })
  }
  if (err instanceof FleetInputError) {
    return NextResponse.json({ error: err.message }, { status: 400 })
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
    return NextResponse.json({ error: 'Élément introuvable' }, { status: 404 })
  }
  console.error(`[fleet] ${context}`, err)
  return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
}

export class FleetInputError extends Error {}

export function parseDate(value: unknown, field: string): Date {
  if (typeof value !== 'string' || !value) throw new FleetInputError(`${field} est requis`)
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) throw new FleetInputError(`${field} est invalide`)
  return d
}

export function parseMoney(value: unknown, field: string): number | undefined {
  if (value === undefined || value === null || value === '') return undefined
  const n = typeof value === 'number' ? value : Number(String(value).replace(',', '.'))
  if (!Number.isFinite(n) || n < 0) throw new FleetInputError(`${field} est invalide`)
  return Math.round(n * 100) / 100
}

export function parseInteger(value: unknown, field: string): number | undefined {
  if (value === undefined || value === null || value === '') return undefined
  const n = Number(value)
  if (!Number.isInteger(n) || n < 0) throw new FleetInputError(`${field} est invalide`)
  return n
}

export function optionalText(value: unknown): string | null | undefined {
  if (value === undefined) return undefined
  if (value === null) return null
  const s = String(value).trim()
  return s ? s : null
}

const bookingInclude = {
  vehicle: { select: { id: true, brand: true, model: true, licensePlate: true } },
  user: { select: { firstName: true, lastName: true, email: true, phone: true } },
} satisfies Prisma.BookingInclude

export const fleetBookingInclude = bookingInclude

type BookingWithRelations = Prisma.BookingGetPayload<{ include: typeof bookingInclude }>

export function serializeBooking(b: BookingWithRelations) {
  const firstName = b.guestFirstName ?? b.user?.firstName ?? null
  const lastName = b.guestLastName ?? b.user?.lastName ?? null
  return {
    id: b.id,
    vehicleId: b.vehicleId,
    vehicleLabel: `${b.vehicle.brand} ${b.vehicle.model}`,
    licensePlate: b.vehicle.licensePlate,
    startDate: b.startDate.toISOString(),
    endDate: b.endDate.toISOString(),
    status: b.status,
    customer: {
      firstName,
      lastName,
      name: [firstName, lastName].filter(Boolean).join(' ') || null,
      email: b.guestEmail ?? b.user?.email ?? null,
      phone: b.guestPhone ?? b.user?.phone ?? null,
    },
    totalPrice: Number(b.totalPrice),
    amountPaid: Number(b.amountPaid),
    depositAmount: b.depositAmount === null ? null : Number(b.depositAmount),
    depositStatus: b.depositStatus,
    contractNumber: b.contractNumber,
    pickupLocation: b.pickupLocation,
    dropoffLocation: b.dropoffLocation,
    notes: b.notes,
    actualPickupAt: b.actualPickupAt?.toISOString() ?? null,
    actualReturnAt: b.actualReturnAt?.toISOString() ?? null,
    mileageOut: b.mileageOut,
    mileageIn: b.mileageIn,
    source: b.stripeCheckoutSessionId ? ('stripe' as const) : ('admin' as const),
    stripeCheckoutSessionId: b.stripeCheckoutSessionId,
    createdAt: b.createdAt.toISOString(),
  }
}

export type FleetBooking = ReturnType<typeof serializeBooking>
