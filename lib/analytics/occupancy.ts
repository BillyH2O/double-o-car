/**
 * Jours loués d'un véhicule sur une période, pour le « taux de remplissage ».
 *
 * Règles (les mêmes que la page Statistiques) :
 * - une location compte sa durée réelle : du 4 à 9 h au 7 à 9 h = 3 jours, pas 4 ;
 * - départs et retours effectifs (retour anticipé = véhicule libéré, retard = véhicule occupé) ;
 * - réservations annulées et paniers Stripe abandonnés exclus ;
 * - réservations présentielles (isFormalBooking) comptées, immobilisations non ;
 * - deux réservations qui se chevauchent sur un même véhicule ne comptent qu'une fois.
 */
import { effectiveEnd, effectiveStart, isLiveBooking, type FleetBookingLike } from '@/lib/fleet/status'

export const DAY_MS = 86_400_000

export interface OccupancyBlock {
  vehicleId: string
  startDate: Date | string
  endDate: Date | string
  isFormalBooking: boolean
}

/** Somme des intervalles [s, e) après fusion des recouvrements, limités à [from, to). */
function unionMs(intervals: [number, number][], from: number, to: number): number {
  const clipped = intervals
    .map(([s, e]) => [Math.max(s, from), Math.min(e, to)] as [number, number])
    .filter(([s, e]) => e > s)
    .sort((a, b) => a[0] - b[0])
  let total = 0
  let curS = -Infinity
  let curE = -Infinity
  for (const [s, e] of clipped) {
    if (s > curE) {
      if (curE > curS) total += curE - curS
      curS = s
      curE = e
    } else if (e > curE) {
      curE = e
    }
  }
  if (curE > curS) total += curE - curS
  return total
}

/** Jours loués (décimaux) par véhicule sur [from, to). */
export function bookedDaysByVehicle(
  vehicleIds: string[],
  bookings: FleetBookingLike[],
  blocks: OccupancyBlock[],
  from: Date,
  to: Date,
  now = Date.now()
): Map<string, number> {
  const intervals = new Map<string, [number, number][]>(vehicleIds.map((id) => [id, []]))
  for (const b of bookings) {
    if (!isLiveBooking(b, now)) continue
    intervals.get(b.vehicleId)?.push([effectiveStart(b), effectiveEnd(b, now)])
  }
  for (const p of blocks) {
    if (!p.isFormalBooking) continue
    intervals.get(p.vehicleId)?.push([new Date(p.startDate).getTime(), new Date(p.endDate).getTime()])
  }
  const out = new Map<string, number>()
  for (const [id, list] of intervals) out.set(id, unionMs(list, from.getTime(), to.getTime()) / DAY_MS)
  return out
}

/** Part d'un intervalle [s, e) comprise dans [from, to), entre 0 et 1. */
export function shareInPeriod(s: number, e: number, from: Date, to: Date): number {
  if (!(e > s)) return 0
  const inside = Math.min(e, to.getTime()) - Math.max(s, from.getTime())
  return inside > 0 ? inside / (e - s) : 0
}

export const round1 = (n: number) => Math.round(n * 10) / 10
export const round2 = (n: number) => Math.round(n * 100) / 100
