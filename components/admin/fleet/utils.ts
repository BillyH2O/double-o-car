import type { FleetTone } from '@/lib/fleet/status'
import type { ViewMode } from './types'

export const HOUR = 60 * 60 * 1000
export const DAY = 24 * HOUR

export function startOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export function startOfWeek(d: Date): Date {
  const x = startOfDay(d)
  const day = (x.getDay() + 6) % 7 // lundi = 0
  return addDays(x, -day)
}

export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

/** Période affichée pour une vue et une date de référence. */
export function viewRange(view: ViewMode, anchor: Date): { from: Date; to: Date } {
  if (view === 'day') {
    const from = startOfDay(anchor)
    return { from, to: addDays(from, 1) }
  }
  if (view === 'week') {
    const from = startOfWeek(anchor)
    return { from, to: addDays(from, 7) }
  }
  const from = startOfMonth(anchor)
  return { from, to: new Date(from.getFullYear(), from.getMonth() + 1, 1) }
}

export function shiftAnchor(view: ViewMode, anchor: Date, dir: 1 | -1): Date {
  if (view === 'day') return addDays(anchor, dir)
  if (view === 'week') return addDays(anchor, 7 * dir)
  return new Date(anchor.getFullYear(), anchor.getMonth() + dir, 1)
}

/** Colonnes de la grille : heures en vue jour, jours sinon. */
export function columns(view: ViewMode, from: Date, to: Date): Date[] {
  const cols: Date[] = []
  if (view === 'day') {
    for (let h = 0; h < 24; h++) cols.push(new Date(from.getTime() + h * HOUR))
    return cols
  }
  for (let d = new Date(from); d < to; d = addDays(d, 1)) cols.push(d)
  return cols
}

export function rangeLabel(view: ViewMode, from: Date, to: Date): string {
  if (view === 'day') {
    return from.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  }
  if (view === 'week') {
    const last = addDays(to, -1)
    const sameMonth = from.getMonth() === last.getMonth()
    return `${from.toLocaleDateString('fr-FR', { day: 'numeric', ...(sameMonth ? {} : { month: 'short' }) })} – ${last.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`
  }
  return from.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
}

export function toLocalInput(d: Date | string | null | undefined): string {
  if (!d) return ''
  const x = new Date(d)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}T${pad(x.getHours())}:${pad(x.getMinutes())}`
}

export function fromLocalInput(value: string): string | null {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

export function fmtDateTime(d: string | Date | null | undefined): string {
  if (!d) return '—'
  return new Date(d).toLocaleString('fr-FR', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function fmtShort(d: string | Date): string {
  return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
}

export function fmtTime(d: string | Date): string {
  return new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

export const money = (n: number) =>
  n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: n % 1 ? 2 : 0 })

export function rentalDays(start: string | Date, end: string | Date): number {
  return Math.max(1, Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / DAY))
}

/** Classes Tailwind par statut : fond du bloc, texte, pastille. */
export const TONE_STYLES: Record<FleetTone, { block: string; dot: string; chip: string }> = {
  available: {
    block: 'bg-emerald-500/90 text-white',
    dot: 'bg-emerald-400',
    chip: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/30',
  },
  rented: {
    block: 'bg-blue-500 text-white shadow-[0_0_0_1px_rgba(147,197,253,0.35)]',
    dot: 'bg-blue-400',
    chip: 'bg-blue-500/15 text-blue-300 ring-blue-400/30',
  },
  upcoming: {
    block: 'bg-orange-500 text-white',
    dot: 'bg-orange-400',
    chip: 'bg-orange-500/15 text-orange-300 ring-orange-400/30',
  },
  late: {
    block: 'bg-red-500 text-white fleet-pulse',
    dot: 'bg-red-500',
    chip: 'bg-red-500/15 text-red-300 ring-red-400/40',
  },
  blocked: {
    block: 'fleet-stripes text-white/90 ring-1 ring-inset ring-white/15',
    dot: 'bg-slate-400',
    chip: 'bg-slate-500/20 text-slate-300 ring-slate-400/30',
  },
  pending: {
    block: 'bg-yellow-300 text-yellow-950 ring-2 ring-inset ring-yellow-100/60 [background-image:repeating-linear-gradient(135deg,transparent_0_8px,rgba(255,255,255,0.25)_8px_10px)]',
    dot: 'bg-yellow-300',
    chip: 'bg-yellow-400/15 text-yellow-200 ring-yellow-300/40',
  },
  done: {
    block: 'bg-white/10 text-white/60 ring-1 ring-inset ring-white/10',
    dot: 'bg-white/40',
    chip: 'bg-white/10 text-white/60 ring-white/15',
  },
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    cache: 'no-store',
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error((data as { error?: string }).error || `Erreur ${res.status}`)
  return data as T
}
