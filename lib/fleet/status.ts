/**
 * Règles de statut du planning de flotte.
 * Module pur (aucun accès base) : utilisé côté serveur pour les indicateurs
 * et côté client pour colorer le planning, afin que les deux disent la même chose.
 */

export type BookingStatusValue = 'PENDING' | 'CONFIRMED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED'
export type DepositStatusValue = 'NONE' | 'PENDING' | 'HELD' | 'RELEASED' | 'RETAINED'

/** Couleur affichée d'un bloc ou d'un véhicule. */
export type FleetTone =
  | 'available' // vert
  | 'rented' // bleu
  | 'upcoming' // orange
  | 'late' // rouge
  | 'blocked' // gris
  | 'pending' // jaune
  | 'done' // terminé (neutre)

export interface FleetBookingLike {
  id: string
  vehicleId: string
  startDate: string | Date
  endDate: string | Date
  status: BookingStatusValue | string
  actualPickupAt?: string | Date | null
  actualReturnAt?: string | Date | null
  stripeCheckoutSessionId?: string | null
  contractNumber?: string | null
  createdAt?: string | Date
}

export interface FleetBlockLike {
  id: string
  vehicleId: string
  startDate: string | Date
  endDate: string | Date
  isFormalBooking?: boolean
}

/**
 * Suivi des retards de restitution désactivé : un véhicule parti et pas encore marqué « rendu »
 * est considéré libre dès sa date de retour prévue (plus de statut rouge « En retard »,
 * plus de blocage de 24 h). Remettre à true pour réactiver.
 */
export const LATE_TRACKING_ENABLED = false

const t = (d: string | Date) => (d instanceof Date ? d.getTime() : new Date(d).getTime())

/** Délai après lequel une demande du site restée PENDING (paiement Stripe ou message WhatsApp) est abandonnée. */
export const STALE_PENDING_MS = 24 * 60 * 60 * 1000

/** Fenêtre "réservé prochainement" pour les indicateurs. */
export const UPCOMING_WINDOW_MS = 7 * 24 * 60 * 60 * 1000

/**
 * Une demande du site jamais finalisée ne bloque plus rien : paiement Stripe non terminé, ou demande
 * WhatsApp sans numéro de contrat (toute réservation saisie ou modifiée par l'admin en a un).
 */
export function isStalePending(b: FleetBookingLike, now: number): boolean {
  if (b.status !== 'PENDING' || !b.createdAt) return false
  if (!b.stripeCheckoutSessionId && b.contractNumber) return false
  return now - t(b.createdAt) > STALE_PENDING_MS
}

/** Réservation qui occupe réellement le véhicule (ni annulée, ni panier abandonné). */
export function isLiveBooking(b: FleetBookingLike, now: number): boolean {
  return b.status !== 'CANCELLED' && !isStalePending(b, now)
}

export function isPickedUp(b: FleetBookingLike): boolean {
  return Boolean(b.actualPickupAt) || b.status === 'ACTIVE'
}

export function isReturned(b: FleetBookingLike): boolean {
  return Boolean(b.actualReturnAt) || b.status === 'COMPLETED'
}

/** Début de l'occupation réelle : départ effectif s'il a eu lieu plus tôt que prévu. */
export function effectiveStart(b: FleetBookingLike): number {
  const planned = t(b.startDate)
  return b.actualPickupAt ? Math.min(planned, t(b.actualPickupAt)) : planned
}

/**
 * Fin de l'occupation réelle :
 * - rendu → date de retour effective (un retour anticipé libère le véhicule) ;
 * - parti et pas rendu → au moins maintenant (un retard bloque le véhicule tant qu'il n'est pas revenu) ;
 * - sinon → date de retour prévue.
 */
export function effectiveEnd(b: FleetBookingLike, now: number): number {
  const planned = t(b.endDate)
  if (b.actualReturnAt) return t(b.actualReturnAt)
  if (b.status === 'COMPLETED') return planned
  if (isPickedUp(b) && LATE_TRACKING_ENABLED) return Math.max(planned, now)
  return planned
}

export function isLate(b: FleetBookingLike, now: number): boolean {
  if (!LATE_TRACKING_ENABLED) return false
  return isLiveBooking(b, now) && isPickedUp(b) && !isReturned(b) && t(b.endDate) < now
}

/** Couleur d'un bloc de réservation dans le planning. */
export function bookingTone(b: FleetBookingLike, now: number): FleetTone {
  if (isReturned(b)) return 'done'
  if (isLate(b, now)) return 'late'
  // Sans suivi des retards : une location dont la date de retour est passée est terminée
  if (!LATE_TRACKING_ENABLED && isPickedUp(b) && t(b.endDate) <= now) return 'done'
  if (isPickedUp(b)) return 'rented'
  if (b.status === 'PENDING') return 'pending'
  return 'upcoming'
}

/** Deux intervalles [a1, a2) et [b1, b2) se chevauchent (un retour et un départ à la même heure ne se gênent pas). */
export function overlaps(a1: number, a2: number, b1: number, b2: number): boolean {
  return a1 < b2 && b1 < a2
}

export interface VehicleNowState {
  tone: FleetTone
  /** Réservation qui occupe le véhicule maintenant, ou la prochaine. */
  bookingId?: string
  blockId?: string
}

/**
 * État du véhicule à l'instant `now`, d'après les départs et retours effectifs.
 * Ordre de priorité : retard > en location > immobilisé > réservé prochainement > disponible.
 */
export function vehicleStateAt(
  vehicle: { isAvailable: boolean },
  bookings: FleetBookingLike[],
  blocks: FleetBlockLike[],
  now: number
): VehicleNowState {
  const live = bookings.filter((b) => isLiveBooking(b, now) && !isReturned(b))

  const late = live.find((b) => isLate(b, now))
  if (late) return { tone: 'late', bookingId: late.id }

  const out = live.find((b) => isPickedUp(b) && (LATE_TRACKING_ENABLED || now < t(b.endDate)))
  if (out) return { tone: 'rented', bookingId: out.id }

  // Réservation présentielle saisie comme période (ancien outil) qui couvre maintenant
  const formal = blocks.find((p) => p.isFormalBooking && t(p.startDate) <= now && now < t(p.endDate))
  if (formal) return { tone: 'rented', blockId: formal.id }

  if (!vehicle.isAvailable) return { tone: 'blocked' }
  const block = blocks.find((p) => !p.isFormalBooking && t(p.startDate) <= now && now < t(p.endDate))
  if (block) return { tone: 'blocked', blockId: block.id }

  const next = live
    .filter((b) => !isPickedUp(b) && t(b.endDate) > now && t(b.startDate) - now <= UPCOMING_WINDOW_MS)
    .sort((a, b) => t(a.startDate) - t(b.startDate))[0]
  if (next) return { tone: 'upcoming', bookingId: next.id }

  return { tone: 'available' }
}

export function paymentState(total: number, paid: number): { label: string; remaining: number; tone: 'paid' | 'partial' | 'unpaid' } {
  const remaining = Math.max(0, Math.round((total - paid) * 100) / 100)
  if (remaining <= 0) return { label: 'Payé', remaining: 0, tone: 'paid' }
  if (paid > 0) return { label: 'Acompte versé', remaining, tone: 'partial' }
  return { label: 'Non payé', remaining, tone: 'unpaid' }
}

export const DEPOSIT_LABELS: Record<DepositStatusValue, string> = {
  NONE: 'Aucune caution',
  PENDING: 'À encaisser',
  HELD: 'Encaissée',
  RELEASED: 'Restituée',
  RETAINED: 'Retenue',
}

export const TONE_LABELS: Record<FleetTone, string> = {
  available: 'Disponible',
  rented: 'En location',
  upcoming: 'Réservation à venir',
  late: 'Retard de restitution',
  blocked: 'Indisponible / maintenance',
  pending: 'En attente de confirmation',
  done: 'Terminée',
}
