import { prisma } from '@/lib/prisma'

/** Mise en forme commune : majuscules, espaces superflus retirés. Chaîne vide → null. */
export function normalizePlate(value: unknown): string | null {
  if (value === undefined || value === null) return null
  const plate = String(value).trim().toUpperCase().replace(/\s+/g, ' ')
  return plate || null
}

/** Clé de comparaison : "50865-D-26", "50865 d 26" et "50865D26" désignent la même plaque. */
function plateKey(plate: string): string {
  return plate.toUpperCase().replace(/[^A-Z0-9؀-ۿ]/g, '')
}

/**
 * Renvoie le véhicule qui porte déjà cette immatriculation (hors `excludeId`), ou null.
 * Deux voitures ne peuvent pas avoir la même plaque.
 */
export async function findPlateOwner(plate: string, excludeId?: string) {
  const key = plateKey(plate)
  if (!key) return null
  const others = await prisma.vehicle.findMany({
    where: { licensePlate: { not: null }, ...(excludeId && { id: { not: excludeId } }) },
    select: { id: true, brand: true, model: true, licensePlate: true },
  })
  return others.find((v) => v.licensePlate && plateKey(v.licensePlate) === key) ?? null
}

export function plateTakenMessage(owner: { brand: string; model: string; licensePlate: string | null }): string {
  return `L'immatriculation ${owner.licensePlate} est déjà utilisée par ${owner.brand} ${owner.model}.`
}
