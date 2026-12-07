/**
 * Calcul des statistiques du panel admin (page /admin/statistics).
 * Fonctions pures : elles reçoivent les lignes de la base et rendent un objet prêt à afficher.
 *
 * Conventions
 * - Les jours sont ceux du fuseau de l'administrateur (décalage `tzOffsetMin`, comme Date#getTimezoneOffset).
 * - Le chiffre d'affaires d'une location est réparti au prorata des jours loués : une location
 *   de 10 jours à cheval sur deux mois compte pour moitié dans chacun.
 * - Occupation = jours loués (réservations + réservations présentielles) / jours disponibles
 *   (véhicules du parc moins les immobilisations : maintenance, etc.).
 * - Une réservation annulée ou un panier Stripe abandonné ne compte ni dans le CA ni dans l'occupation.
 */
import { effectiveEnd, effectiveStart, isLiveBooking, type FleetBookingLike } from '@/lib/fleet/status'

export const RANGES = ['7d', '30d', '90d', '12m', 'ytd'] as const
/** Période glissante, ou un mois calendaire précis au format AAAA-MM (ex. 2026-11). */
export type AnalyticsRange = (typeof RANGES)[number] | `${number}-${number}`

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/
export const isMonthRange = (r: string): r is `${number}-${number}` => MONTH_RE.test(r)
export const isAnalyticsRange = (r: string | null): r is AnalyticsRange =>
  !!r && ((RANGES as readonly string[]).includes(r) || isMonthRange(r))
export type Granularity = 'day' | 'week' | 'month'

const DAY = 86_400_000

export interface AnalyticsBooking extends FleetBookingLike {
  createdAt: Date
  startDate: Date
  endDate: Date
  totalPrice: number
  amountPaid: number
  pickupLocation: string | null
  email: string | null
}

export interface AnalyticsBlock {
  id: string
  vehicleId: string
  startDate: Date
  endDate: Date
  isFormalBooking: boolean
  /** Période créée automatiquement pour refléter une réservation : ignorée. */
  mirror: boolean
}

export interface AnalyticsVehicle {
  id: string
  label: string
  licensePlate: string | null
  category: string | null
  createdAt: Date
}

export interface Kpi {
  value: number
  previous: number
}

export interface SeriesPoint {
  key: string
  start: string
  label: string
  revenue: number
  previousRevenue: number
  bookings: number
  online: number
  manual: number
  occupancy: number
  bookedDays: number
}

export interface Ranked {
  id: string
  label: string
  sublabel?: string | null
  value: number
  secondary?: number
}

export interface AnalyticsResult {
  range: AnalyticsRange
  granularity: Granularity
  start: string
  end: string
  previousStart: string
  generatedAt: string
  kpis: {
    revenue: Kpi
    occupancy: Kpi
    bookings: Kpi
    averageBasket: Kpi
    averageDuration: Kpi
    adr: Kpi
    cancellationRate: Kpi
    collected: Kpi
  }
  series: SeriesPoint[]
  vehicles: (Ranked & { occupancy: number; bookedDays: number })[]
  categories: Ranked[]
  status: Ranked[]
  channels: Ranked[]
  weekdays: Ranked[]
  leadTime: Ranked[]
  durations: Ranked[]
  locations: Ranked[]
  customers: { unique: number; returning: number }
  outstanding: number
  forward: { revenue: number; occupancy: number; bookings: number; days: number }
}

/* ---------- Jours locaux ---------- */

function dayTools(tzOffsetMin: number) {
  const shift = -tzOffsetMin * 60_000
  /** Index de jour local d'un instant. */
  const dayOf = (ts: number) => Math.floor((ts + shift) / DAY)
  /** Instant de minuit local du jour d. */
  const startOfDay = (d: number) => d * DAY - shift
  /** Date "murale" (champs UTC = champs locaux) pour les calculs de calendrier. */
  const wall = (d: number) => new Date(d * DAY)
  const fromWall = (date: Date) => Math.floor(date.getTime() / DAY)
  return { dayOf, startOfDay, wall, fromWall }
}

export function rangeBounds(range: AnalyticsRange, now: number, tzOffsetMin: number) {
  const { dayOf, wall, fromWall } = dayTools(tzOffsetMin)
  const today = dayOf(now)
  const endDay = today + 1 // exclusif
  let startDay: number
  if (isMonthRange(range)) {
    // Mois calendaire : du 1er au dernier jour inclus, comparé aux jours qui le précèdent
    const [y, m] = range.split('-').map(Number)
    const first = fromWall(new Date(Date.UTC(y, m - 1, 1)))
    const next = fromWall(new Date(Date.UTC(y, m, 1)))
    return { startDay: first, endDay: next, length: next - first, granularity: 'day' as Granularity }
  }
  switch (range) {
    case '7d':
      startDay = endDay - 7
      break
    case '30d':
      startDay = endDay - 30
      break
    case '90d':
      startDay = endDay - 90
      break
    case '12m': {
      const w = wall(today)
      startDay = fromWall(new Date(Date.UTC(w.getUTCFullYear(), w.getUTCMonth() - 11, 1)))
      break
    }
    case 'ytd': {
      const w = wall(today)
      startDay = fromWall(new Date(Date.UTC(w.getUTCFullYear(), 0, 1)))
      break
    }
    default:
      startDay = endDay - 30
  }
  const length = endDay - startDay
  const granularity: Granularity =
    range === '12m' ? 'month' : range === 'ytd' ? (length > 120 ? 'month' : length > 31 ? 'week' : 'day') : range === '90d' ? 'week' : 'day'
  return { startDay, endDay, length, granularity }
}

/* ---------- Libellés ---------- */

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

function bucketOf(d: number, g: Granularity, wall: (d: number) => Date, fromWall: (x: Date) => number): number {
  if (g === 'day') return d
  const w = wall(d)
  if (g === 'week') return d - ((w.getUTCDay() + 6) % 7) // lundi
  return fromWall(new Date(Date.UTC(w.getUTCFullYear(), w.getUTCMonth(), 1)))
}

function bucketLabel(d: number, g: Granularity, wall: (d: number) => Date): string {
  const w = wall(d)
  if (g === 'month') return `${MONTHS[w.getUTCMonth()]} ${String(w.getUTCFullYear()).slice(2)}`
  return `${w.getUTCDate()} ${MONTHS[w.getUTCMonth()]}`
}

/* ---------- Calcul ---------- */

const round = (n: number, p = 2) => Math.round(n * 10 ** p) / 10 ** p

export function computeAnalytics(input: {
  range: AnalyticsRange
  now: number
  tzOffsetMin: number
  vehicles: AnalyticsVehicle[]
  bookings: AnalyticsBooking[]
  blocks: AnalyticsBlock[]
}): AnalyticsResult {
  const { range, now, tzOffsetMin, vehicles } = input
  const { dayOf, startOfDay, wall, fromWall } = dayTools(tzOffsetMin)
  const { startDay, endDay, length, granularity } = rangeBounds(range, now, tzOffsetMin)
  const prevStartDay = startDay - length
  const fwdStartDay = dayOf(now)
  const fwdEndDay = fwdStartDay + 30

  // Fenêtre de calcul jour par jour : période précédente → fin de la projection à 30 jours
  const winStart = Math.min(prevStartDay, fwdStartDay)
  const winEnd = Math.max(endDay, fwdEndDay)
  const n = winEnd - winStart
  const revenue = new Float64Array(n)
  const booked = new Float64Array(n)
  const unavailable = new Float64Array(n)
  const capacity = new Float64Array(n)

  const vehicleBooked = new Map<string, number>()
  const vehicleRevenue = new Map<string, number>()
  const vehicleUnavailable = new Map<string, number>()
  const inCurrent = (d: number) => d >= startDay && d < endDay

  /** Répartit l'intervalle [a, b) sur les jours de la fenêtre. */
  const spread = (a: number, b: number, fn: (dayIdx: number, day: number, fraction: number) => void) => {
    if (!(b > a)) return
    const first = Math.max(dayOf(a), winStart)
    const last = Math.min(dayOf(b - 1), winEnd - 1)
    for (let d = first; d <= last; d++) {
      const s = Math.max(a, startOfDay(d))
      const e = Math.min(b, startOfDay(d + 1))
      if (e > s) fn(d - winStart, d, (e - s) / DAY)
    }
  }

  // Entrée dans le parc : date de création, ou première location / immobilisation si elle est plus ancienne
  // (véhicules saisis dans l'outil après avoir déjà été loués)
  const since = new Map<string, number>()
  for (const v of vehicles) since.set(v.id, v.createdAt.getTime())
  for (const x of [...input.bookings, ...input.blocks]) {
    const cur = since.get(x.vehicleId)
    if (cur !== undefined && x.startDate.getTime() < cur) since.set(x.vehicleId, x.startDate.getTime())
  }

  for (const v of vehicles) {
    const from = Math.max(dayOf(since.get(v.id)!), winStart)
    for (let d = from; d < winEnd; d++) capacity[d - winStart] += 1
  }

  const live = input.bookings.filter((b) => isLiveBooking(b, now))
  for (const b of live) {
    const ps = b.startDate.getTime()
    const pe = b.endDate.getTime()
    const perDay = pe > ps ? (b.totalPrice / (pe - ps)) * DAY : 0
    // Le CA suit les dates prévues (prix convenu), l'occupation suit les départs / retours réels
    spread(ps, pe, (i, d, f) => {
      revenue[i] += perDay * f
      if (inCurrent(d)) vehicleRevenue.set(b.vehicleId, (vehicleRevenue.get(b.vehicleId) ?? 0) + perDay * f)
    })
    spread(effectiveStart(b), effectiveEnd(b, now), (i, d, f) => {
      booked[i] += f
      if (inCurrent(d)) vehicleBooked.set(b.vehicleId, (vehicleBooked.get(b.vehicleId) ?? 0) + f)
    })
  }

  for (const p of input.blocks) {
    if (p.mirror) continue
    spread(p.startDate.getTime(), p.endDate.getTime(), (i, d, f) => {
      if (p.isFormalBooking) {
        booked[i] += f
        if (inCurrent(d)) vehicleBooked.set(p.vehicleId, (vehicleBooked.get(p.vehicleId) ?? 0) + f)
      } else {
        unavailable[i] += f
        if (inCurrent(d)) vehicleUnavailable.set(p.vehicleId, (vehicleUnavailable.get(p.vehicleId) ?? 0) + f)
      }
    })
  }

  const sum = (arr: Float64Array, a: number, b: number) => {
    let s = 0
    for (let d = a; d < b; d++) s += arr[d - winStart]
    return s
  }
  const occupancyOf = (a: number, b: number) => {
    const cap = sum(capacity, a, b) - sum(unavailable, a, b)
    return cap > 0 ? Math.min(1, sum(booked, a, b) / cap) : 0
  }

  // Réservations créées dans une période (hors annulations pour les montants)
  const createdIn = (a: number, b: number) =>
    input.bookings.filter((x) => {
      const d = dayOf(x.createdAt.getTime())
      return d >= a && d < b
    })
  const cur = createdIn(startDay, endDay)
  const prev = createdIn(prevStartDay, startDay)
  const liveOf = (list: AnalyticsBooking[]) => list.filter((x) => isLiveBooking(x, now))
  const curLive = liveOf(cur)
  const prevLive = liveOf(prev)
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)
  const duration = (x: AnalyticsBooking) => Math.max(1, Math.ceil((x.endDate.getTime() - x.startDate.getTime()) / DAY))
  const cancelRate = (list: AnalyticsBooking[]) =>
    list.length ? list.filter((x) => x.status === 'CANCELLED').length / list.length : 0

  const revCur = sum(revenue, startDay, endDay)
  const revPrev = sum(revenue, prevStartDay, startDay)
  const bookedCur = sum(booked, startDay, endDay)
  const bookedPrev = sum(booked, prevStartDay, startDay)

  /* Séries */
  const buckets = new Map<number, SeriesPoint>()
  const order: number[] = []
  for (let d = startDay; d < endDay; d++) {
    const k = bucketOf(d, granularity, wall, fromWall)
    if (!buckets.has(k)) {
      order.push(k)
      buckets.set(k, {
        key: String(k),
        start: new Date(startOfDay(Math.max(k, startDay))).toISOString(),
        label: bucketLabel(k, granularity, wall),
        revenue: 0,
        previousRevenue: 0,
        bookings: 0,
        online: 0,
        manual: 0,
        occupancy: 0,
        bookedDays: 0,
      })
    }
    const pt = buckets.get(k)!
    pt.revenue += revenue[d - winStart]
    pt.previousRevenue += revenue[d - length - winStart]
    pt.bookedDays += booked[d - winStart]
  }
  for (const k of order) {
    const pt = buckets.get(k)!
    // Bornes du seau limitées à la période
    const a = Math.max(k, startDay)
    let b = a
    while (b < endDay && bucketOf(b, granularity, wall, fromWall) === k) b++
    pt.occupancy = round(occupancyOf(a, b) * 100, 1)
  }
  for (const x of curLive) {
    const k = bucketOf(dayOf(x.createdAt.getTime()), granularity, wall, fromWall)
    const pt = buckets.get(k)
    if (!pt) continue
    pt.bookings += 1
    if (x.stripeCheckoutSessionId) pt.online += 1
    else pt.manual += 1
  }
  const series = order.map((k) => {
    const pt = buckets.get(k)!
    return { ...pt, revenue: round(pt.revenue), previousRevenue: round(pt.previousRevenue), bookedDays: round(pt.bookedDays, 1) }
  })

  /* Véhicules */
  const vehicleRows = vehicles
    .map((v) => {
      const from = Math.max(dayOf(since.get(v.id)!), startDay)
      const cap = Math.max(0, endDay - from) - (vehicleUnavailable.get(v.id) ?? 0)
      const days = vehicleBooked.get(v.id) ?? 0
      return {
        id: v.id,
        label: v.label,
        sublabel: v.licensePlate,
        value: round(vehicleRevenue.get(v.id) ?? 0),
        occupancy: cap > 0 ? round(Math.min(1, days / cap) * 100, 1) : 0,
        bookedDays: round(days, 1),
      }
    })
    .sort((a, b) => b.value - a.value || b.occupancy - a.occupancy)

  const categoryMap = new Map<string, number>()
  for (const v of vehicles) {
    const cat = v.category || 'Sans catégorie'
    categoryMap.set(cat, (categoryMap.get(cat) ?? 0) + (vehicleRevenue.get(v.id) ?? 0))
  }
  const categories = [...categoryMap.entries()]
    .map(([label, value]) => ({ id: label, label, value: round(value) }))
    .sort((a, b) => b.value - a.value)

  /* Répartitions (réservations créées dans la période) */
  // Les locations terminées ne sont pas affichées : seules comptent celles à suivre
  const STATUS_LABELS: Record<string, string> = {
    CONFIRMED: 'Confirmées',
    ACTIVE: 'En cours',
    PENDING: 'En attente',
    CANCELLED: 'Annulées',
  }
  const status = Object.entries(STATUS_LABELS).map(([id, label]) => ({
    id,
    label,
    value: cur.filter((x) => (id === 'PENDING' ? x.status === 'PENDING' && isLiveBooking(x, now) : x.status === id)).length,
  }))

  const online = curLive.filter((x) => x.stripeCheckoutSessionId)
  const manual = curLive.filter((x) => !x.stripeCheckoutSessionId)
  const channels = [
    { id: 'online', label: 'Site (paiement en ligne)', value: online.length, secondary: round(online.reduce((s, x) => s + x.totalPrice, 0)) },
    { id: 'manual', label: 'Saisie manuelle', value: manual.length, secondary: round(manual.reduce((s, x) => s + x.totalPrice, 0)) },
  ]

  // Départs de la période par jour de semaine
  const departures = live.filter((x) => inCurrent(dayOf(x.startDate.getTime())))
  const weekdays = WEEKDAYS.map((label, i) => ({
    id: String(i),
    label,
    value: departures.filter((x) => (wall(dayOf(x.startDate.getTime())).getUTCDay() + 6) % 7 === i).length,
  }))

  const LEAD = [
    ['0-1', 'Moins de 2 j', 0, 2],
    ['2-7', '2 à 7 j', 2, 8],
    ['8-14', '8 à 14 j', 8, 15],
    ['15-30', '15 à 30 j', 15, 31],
    ['31-60', '31 à 60 j', 31, 61],
    ['60+', 'Plus de 60 j', 61, Infinity],
  ] as const
  const leadTime = LEAD.map(([id, label, a, b]) => ({
    id,
    label,
    value: curLive.filter((x) => {
      const days = Math.max(0, Math.floor((x.startDate.getTime() - x.createdAt.getTime()) / DAY))
      return days >= a && days < b
    }).length,
  }))

  const DUR = [
    ['1-2', '1 à 2 j', 1, 3],
    ['3-4', '3 à 4 j', 3, 5],
    ['5-7', '5 à 7 j', 5, 8],
    ['8-14', '8 à 14 j', 8, 15],
    ['15-29', '15 à 29 j', 15, 30],
    ['30+', '30 j et plus', 30, Infinity],
  ] as const
  const durations = DUR.map(([id, label, a, b]) => ({
    id,
    label,
    value: curLive.filter((x) => duration(x) >= a && duration(x) < b).length,
  }))

  const locMap = new Map<string, number>()
  for (const x of curLive) {
    const loc = (x.pickupLocation || '').trim()
    if (!loc) continue
    const key = loc.toLowerCase()
    locMap.set(key, (locMap.get(key) ?? 0) + 1)
  }
  const locLabels = new Map(curLive.filter((x) => x.pickupLocation).map((x) => [x.pickupLocation!.trim().toLowerCase(), x.pickupLocation!.trim()]))
  const locations = [...locMap.entries()]
    .map(([k, value]) => ({ id: k, label: locLabels.get(k) ?? k, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6)

  /* Clients */
  const firstSeen = new Map<string, number>()
  for (const x of input.bookings) {
    if (!x.email || !isLiveBooking(x, now)) continue
    const e = x.email.toLowerCase()
    const t = x.createdAt.getTime()
    if (!firstSeen.has(e) || t < firstSeen.get(e)!) firstSeen.set(e, t)
  }
  const curEmails = new Set(curLive.filter((x) => x.email).map((x) => x.email!.toLowerCase()))
  const periodStartTs = startOfDay(startDay)
  const returning = [...curEmails].filter((e) => (firstSeen.get(e) ?? Infinity) < periodStartTs).length

  /* Reste à encaisser : locations vivantes déjà terminées ou en cours */
  const outstanding = live
    .filter((x) => x.startDate.getTime() <= now)
    .reduce((s, x) => s + Math.max(0, x.totalPrice - x.amountPaid), 0)

  /* Projection 30 jours */
  const fwdBookings = live.filter((x) => {
    const d = dayOf(x.startDate.getTime())
    return d >= fwdStartDay && d < fwdEndDay
  }).length

  return {
    range,
    granularity,
    start: new Date(startOfDay(startDay)).toISOString(),
    end: new Date(startOfDay(endDay)).toISOString(),
    previousStart: new Date(startOfDay(prevStartDay)).toISOString(),
    generatedAt: new Date(now).toISOString(),
    kpis: {
      revenue: { value: round(revCur), previous: round(revPrev) },
      occupancy: { value: round(occupancyOf(startDay, endDay) * 100, 1), previous: round(occupancyOf(prevStartDay, startDay) * 100, 1) },
      bookings: { value: curLive.length, previous: prevLive.length },
      averageBasket: { value: round(avg(curLive.map((x) => x.totalPrice))), previous: round(avg(prevLive.map((x) => x.totalPrice))) },
      averageDuration: { value: round(avg(curLive.map(duration)), 1), previous: round(avg(prevLive.map(duration)), 1) },
      adr: { value: bookedCur ? round(revCur / bookedCur) : 0, previous: bookedPrev ? round(revPrev / bookedPrev) : 0 },
      cancellationRate: { value: round(cancelRate(cur) * 100, 1), previous: round(cancelRate(prev) * 100, 1) },
      collected: {
        value: round(curLive.reduce((s, x) => s + x.amountPaid, 0)),
        previous: round(prevLive.reduce((s, x) => s + x.amountPaid, 0)),
      },
    },
    series,
    vehicles: vehicleRows,
    categories,
    status,
    channels,
    weekdays,
    leadTime,
    durations,
    locations,
    customers: { unique: curEmails.size, returning },
    outstanding: round(outstanding),
    forward: {
      revenue: round(sum(revenue, fwdStartDay, fwdEndDay)),
      occupancy: round(occupancyOf(fwdStartDay, fwdEndDay) * 100, 1),
      bookings: fwdBookings,
      days: 30,
    },
  }
}
