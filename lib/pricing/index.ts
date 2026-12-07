import { prisma } from '@/lib/prisma'

/** Prix spécial d'une période : jours entiers, fin incluse (clés AAAA-MM-JJ). */
export interface PriceRule {
  startDate: Date | string
  endDate: Date | string
  pricePerDay: number | string | { toString(): string }
  createdAt?: Date | string
}

export interface RentalPrice {
  days: number
  /** Prix moyen par jour sur la location. */
  pricePerDay: number
  totalPrice: number
  /** Prix de base du véhicule (hors période spéciale). */
  basePricePerDay: number
  /** true si au moins un jour est facturé à un prix de période. */
  hasSpecialPrice: boolean
}

const DAY = 86_400_000

export const dayKey = (d: Date | string) => new Date(d).toISOString().slice(0, 10)

/** Nombre de jours facturés : toute journée entamée compte. */
export function rentalDays(start: Date, end: Date) {
  return Math.ceil((end.getTime() - start.getTime()) / DAY)
}

/**
 * Prix d'une location jour par jour : chaque jour prend le prix de la période qui le couvre
 * (la plus récente si plusieurs se chevauchent), sinon le prix de base du véhicule.
 */
export function computeRentalPrice(basePricePerDay: number, rules: PriceRule[], start: Date, end: Date): RentalPrice {
  const days = rentalDays(start, end)
  const sorted = [...rules].sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime())
  const first = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate())
  let total = 0
  let special = false
  for (let i = 0; i < Math.max(0, days); i++) {
    const key = dayKey(new Date(first + i * DAY))
    const rule = sorted.find((r) => dayKey(r.startDate) <= key && key <= dayKey(r.endDate))
    if (rule) special = true
    total += rule ? Number(rule.pricePerDay) : basePricePerDay
  }
  total = Math.round(total * 100) / 100
  return {
    days,
    totalPrice: total,
    pricePerDay: days > 0 ? Math.round((total / days) * 100) / 100 : basePricePerDay,
    basePricePerDay,
    hasSpecialPrice: special,
  }
}

/** Charge les périodes du véhicule qui touchent la location puis calcule le prix. */
export async function priceRental(vehicle: { id: string; pricePerDay: unknown }, start: Date, end: Date) {
  const rules = await prisma.vehiclePriceRule.findMany({
    where: {
      vehicleId: vehicle.id,
      startDate: { lte: new Date(end.getTime() + DAY) },
      endDate: { gte: new Date(start.getTime() - DAY) },
    },
  })
  return computeRentalPrice(Number(vehicle.pricePerDay), rules, start, end)
}
