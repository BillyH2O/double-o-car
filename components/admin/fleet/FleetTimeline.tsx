"use client"

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  bookingTone,
  effectiveEnd,
  effectiveStart,
  paymentState,
  TONE_LABELS,
  type FleetTone,
} from '@/lib/fleet/status'
import type { FleetBlock, FleetBooking, FleetVehicle, Selection, ViewMode } from './types'
import { HOUR, TONE_STYLES, columns, fmtShort, fmtTime, startOfDay } from './utils'

interface Props {
  view: ViewMode
  from: Date
  to: Date
  now: number
  vehicles: FleetVehicle[]
  bookings: FleetBooking[]
  blocks: FleetBlock[]
  customerQuery: string
  selected: Selection
  onSelect: (s: Selection) => void
}

interface Item {
  key: string
  kind: 'booking' | 'block'
  id: string
  start: number
  end: number
  /** Fin prévue, pour dessiner la part en retard. */
  plannedEnd: number
  tone: FleetTone
  title: string
  subtitle: string
  tooltip: string
  dueBadge: boolean
  dimmed: boolean
  lane: number
}

// Planning dézoomé : lignes et colonnes compactes pour voir tout le parc et tout le mois d'un coup
const LANE_H = 34
const MIN_COL: Record<ViewMode, number> = { day: 40, week: 64, month: 28 }

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return { ref, width }
}

export function FleetTimeline({ view, from, to, now, vehicles, bookings, blocks, customerQuery, selected, onSelect }: Props) {
  const { ref: scroller, width } = useWidth<HTMLDivElement>()
  // Colonne des véhicules plus étroite sur téléphone (portrait ou paysage) : plus de place pour le planning
  const shortScreen = typeof window !== 'undefined' && window.innerHeight < 540
  const left = width && (width < 640 || shortScreen) ? 108 : 188
  const cols = useMemo(() => columns(view, from, to), [view, from, to])
  const colW = Math.max(MIN_COL[view], width ? Math.floor((width - left) / cols.length) : MIN_COL[view])
  const trackW = colW * cols.length
  const span = to.getTime() - from.getTime()
  const x = (t: number) => ((t - from.getTime()) / span) * trackW

  // Placer "maintenant" au centre de l'écran à l'ouverture et lors d'un changement de période
  const lastCentered = useRef('')
  useEffect(() => {
    const el = scroller.current
    const key = `${view}|${from.getTime()}|${width > 0}`
    if (!el || !width || lastCentered.current === key) return
    lastCentered.current = key
    const n = Date.now()
    if (n >= from.getTime() && n < to.getTime()) {
      el.scrollLeft = Math.max(0, x(n) - (width - left) / 3)
    } else {
      el.scrollLeft = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, from, to, width])

  // Défilement horizontal : garde le nom visible quand un bloc commence hors écran
  const [scrollX, setScrollX] = useState(0)
  const frame = useRef(0)
  const onScroll = () => {
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => setScrollX(scroller.current?.scrollLeft ?? 0))
  }

  const q = customerQuery.trim().toLowerCase()

  const rows = useMemo(() => {
    const byVehicle = new Map<string, Item[]>()
    const push = (vehicleId: string, item: Omit<Item, 'lane'>) => {
      if (item.end <= from.getTime() || item.start >= to.getTime()) return
      const list = byVehicle.get(vehicleId) ?? []
      list.push({ ...item, lane: 0 })
      byVehicle.set(vehicleId, list)
    }

    for (const b of bookings) {
      const tone = bookingTone(b, now)
      const start = effectiveStart(b)
      const end = effectiveEnd(b, now)
      const name = b.customer.name || 'Client sans nom'
      const pay = paymentState(b.totalPrice, b.amountPaid)
      push(b.vehicleId, {
        key: `b-${b.id}`,
        kind: 'booking',
        id: b.id,
        start,
        end,
        plannedEnd: new Date(b.endDate).getTime(),
        tone,
        title: name,
        subtitle: `${fmtShort(b.startDate)} ${fmtTime(b.startDate)} → ${fmtShort(b.endDate)} ${fmtTime(b.endDate)}`,
        tooltip: `${name} — ${TONE_LABELS[tone]}\n${fmtShort(b.startDate)} ${fmtTime(b.startDate)} → ${fmtShort(b.endDate)} ${fmtTime(b.endDate)}\n${pay.label}${pay.remaining ? ` · reste ${pay.remaining} €` : ''}`,
        dueBadge: pay.remaining > 0 && tone !== 'done',
        dimmed: Boolean(q) && !name.toLowerCase().includes(q) && !(b.customer.phone ?? '').includes(q),
      })
    }

    for (const p of blocks) {
      const start = new Date(p.startDate).getTime()
      const end = new Date(p.endDate).getTime()
      const tone: FleetTone = p.isFormalBooking ? (end <= now ? 'done' : start <= now ? 'rented' : 'upcoming') : 'blocked'
      const label = p.reason || (p.isFormalBooking ? 'Réservation en agence' : 'Indisponible')
      push(p.vehicleId, {
        key: `p-${p.id}`,
        kind: 'block',
        id: p.id,
        start,
        end,
        plannedEnd: end,
        tone,
        title: label,
        subtitle: `${fmtShort(p.startDate)} → ${fmtShort(p.endDate)}`,
        tooltip: `${label}\n${fmtShort(p.startDate)} → ${fmtShort(p.endDate)}`,
        dueBadge: false,
        dimmed: Boolean(q),
      })
    }

    return vehicles.map((v) => {
      const items = (byVehicle.get(v.id) ?? []).sort((a, b) => a.start - b.start)
      // Répartition en couloirs si des périodes se recouvrent (données anciennes)
      const laneEnds: number[] = []
      for (const it of items) {
        let lane = laneEnds.findIndex((e) => e <= it.start)
        if (lane === -1) lane = laneEnds.length
        laneEnds[lane] = it.end
        it.lane = lane
      }
      return { vehicle: v, items, lanes: Math.max(1, laneEnds.length) }
    })
  }, [vehicles, bookings, blocks, from, to, now, q])

  const todayStart = startOfDay(new Date(now)).getTime()
  const nowX = now >= from.getTime() && now < to.getTime() ? x(now) : null

  const openAt = (vehicleId: string, e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const t = from.getTime() + ((e.clientX - rect.left) / trackW) * span
    let start: Date
    if (view === 'day') {
      start = new Date(Math.floor(t / HOUR) * HOUR)
    } else {
      start = startOfDay(new Date(t))
      start.setHours(10, 0, 0, 0)
    }
    const end = new Date(start)
    if (view === 'day') end.setHours(end.getHours() + 24)
    else end.setDate(end.getDate() + 3)
    onSelect({ kind: 'new-booking', vehicleId, start, end })
  }

  const isSelected = (kind: string, id: string) =>
    selected !== null && 'id' in selected && selected.kind === kind && selected.id === id

  return (
    <div
      ref={scroller}
      onScroll={onScroll}
      className="fleet-timeline relative max-h-[calc(100dvh-18rem)] min-h-[320px] overflow-auto overscroll-contain rounded-2xl bg-solid/60 ring-1 ring-tint/10 [scrollbar-color:rgba(255,255,255,0.2)_transparent]"
    >
      <div className="relative" style={{ width: left + trackW }}>
        {/* En-tête : reste visible en défilant vers le bas */}
        <div className="sticky top-0 z-30 flex border-b border-tint/10 bg-solid/95 backdrop-blur">
          <div
            className="sticky left-0 z-40 flex shrink-0 items-end border-r border-tint/10 bg-solid px-2.5 pb-1.5 text-[10px] font-medium uppercase tracking-wide text-ink/50"
            style={{ width: left }}
          >
            {vehicles.length} véhicule{vehicles.length > 1 ? 's' : ''}
          </div>
          <div className="relative flex h-11" style={{ width: trackW }}>
            {cols.map((c) => {
              const isToday = view !== 'day' && c.getTime() === todayStart
              const weekend = view !== 'day' && (c.getDay() === 0 || c.getDay() === 6)
              const firstOfMonth = view !== 'day' && c.getDate() === 1
              return (
                <div
                  key={c.getTime()}
                  className={`relative flex shrink-0 flex-col items-center justify-end pb-1 border-r border-tint/[0.06] ${weekend ? 'bg-tint/[0.03]' : ''}`}
                  style={{ width: colW }}
                >
                  {view === 'day' ? (
                    <span className="text-[11px] tabular-nums text-ink/60">{String(c.getHours()).padStart(2, '0')}h</span>
                  ) : (
                    <>
                      <span className={`text-[9px] leading-none uppercase ${weekend ? 'text-ink/35' : 'text-ink/45'}`}>
                        {c.toLocaleDateString('fr-FR', { weekday: colW >= 60 ? 'short' : 'narrow' })}
                        {firstOfMonth && view === 'week' ? ` · ${c.toLocaleDateString('fr-FR', { month: 'short' })}` : ''}
                      </span>
                      <span
                        className={`mt-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-0.5 text-xs font-semibold tabular-nums ${
                          isToday ? 'bg-[#003CF0] text-white shadow-[0_0_12px_rgba(0,60,240,0.8)]' : weekend ? 'text-white/45' : 'text-white/85'
                        }`}
                      >
                        {c.getDate()}
                      </span>
                    </>
                  )}
                </div>
              )
            })}
            {nowX !== null && (
              <div className="pointer-events-none absolute bottom-0 z-10 -translate-x-1/2" style={{ left: nowX }}>
                <div className="rounded-full bg-rose-500 px-1.5 py-px text-[10px] font-semibold text-white shadow">
                  {fmtTime(new Date(now))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Fond : week-ends, jour courant, ligne "maintenant" */}
        <div className="pointer-events-none absolute bottom-0 top-11 z-0 flex" style={{ left, width: trackW }}>
          {cols.map((c) => {
            const weekend = view !== 'day' && (c.getDay() === 0 || c.getDay() === 6)
            const isToday = view !== 'day' && c.getTime() === todayStart
            return (
              <div
                key={c.getTime()}
                className={`h-full shrink-0 border-r border-tint/[0.05] ${isToday ? 'bg-[#003CF0]/[0.12]' : weekend ? 'bg-tint/[0.025]' : ''}`}
                style={{ width: colW }}
              />
            )
          })}
        </div>
        {nowX !== null && (
          <div
            className="pointer-events-none absolute bottom-0 top-11 z-[15] w-0.5 bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.8)]"
            style={{ left: left + nowX - 1 }}
          />
        )}

        {/* Lignes véhicules */}
        {rows.map(({ vehicle: v, items, lanes }) => {
          const tone = v.state.tone
          return (
            <div key={v.id} className="relative flex border-b border-tint/[0.07]">
              <button
                type="button"
                onClick={() => onSelect({ kind: 'vehicle', id: v.id })}
                className={`sticky left-0 z-20 flex shrink-0 items-center gap-2 border-r border-tint/10 px-2.5 text-left transition-colors hover:bg-solid-raised ${
                  isSelected('vehicle', v.id) ? 'bg-solid-raised' : 'bg-solid'
                }`}
                style={{ width: left, minHeight: lanes * LANE_H }}
                title={TONE_LABELS[tone]}
              >
                <span className={`h-2 w-2 shrink-0 rounded-full ring-2 ring-solid ${TONE_STYLES[tone].dot}`} />
                <span className="min-w-0">
                  <span className="block truncate font-mono text-[11.5px] font-semibold leading-tight tracking-wide text-ink">
                    {v.licensePlate || <span className="font-sans font-normal italic text-ink/40">Sans immat.</span>}
                  </span>
                  <span className="block truncate text-[10.5px] leading-tight text-ink/55">
                    {v.brand} {v.model}
                    {v.category && left > 180 ? <span className="text-ink/35"> · {v.category}</span> : null}
                  </span>
                </span>
              </button>

              <div
                className="relative shrink-0 cursor-cell"
                style={{ width: trackW, height: lanes * LANE_H }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) openAt(v.id, e)
                }}
                title="Cliquer pour créer une réservation"
              >
                {items.map((it) => {
                  const l = Math.max(0, x(it.start))
                  const r = Math.min(trackW, x(it.end))
                  const w = Math.max(6, r - l)
                  const cutLeft = x(it.start) < 0
                  const cutRight = x(it.end) > trackW
                  const lateFrom = it.tone === 'late' ? Math.max(0, x(it.plannedEnd) - l) : null
                  const active = isSelected(it.kind, it.id)
                  const labelShift = Math.max(0, Math.min(scrollX - l, w - 90))
                  return (
                    <button
                      key={it.key}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onSelect({ kind: it.kind, id: it.id })
                      }}
                      title={it.tooltip}
                      className={`absolute z-10 flex items-center overflow-hidden px-1.5 text-left text-[11px] leading-tight transition-[transform,box-shadow,opacity] hover:z-20 hover:-translate-y-px hover:shadow-lg focus-visible:outline-2 focus-visible:outline-ink ${
                        TONE_STYLES[it.tone].block
                      } ${cutLeft ? 'rounded-l-sm' : 'rounded-l-md'} ${cutRight ? 'rounded-r-sm' : 'rounded-r-md'} ${
                        active ? 'z-20 outline-2 outline-offset-1 outline-ink' : ''
                      } ${it.dimmed ? 'opacity-25' : ''}`}
                      style={{ left: l + 1, width: w - 2, top: it.lane * LANE_H + 4, height: LANE_H - 8 }}
                    >
                      {lateFrom !== null && lateFrom < w && (
                        <span
                          className="pointer-events-none absolute inset-y-0 right-0 [background-image:repeating-linear-gradient(135deg,rgba(0,0,0,0.25)_0_6px,transparent_6px_12px)]"
                          style={{ left: lateFrom }}
                        />
                      )}
                      {w > 34 && (
                        <span className="relative min-w-0 flex-1" style={labelShift ? { transform: `translateX(${labelShift}px)` } : undefined}>
                          <span className="block truncate font-semibold">
                            {cutLeft && '‹ '}
                            {it.title}
                            {w > 210 && <span className="ml-1.5 font-normal opacity-75">{it.subtitle}</span>}
                          </span>
                        </span>
                      )}
                      {it.tone === 'late' && w > 60 && (
                        <span className="relative ml-1 rounded bg-white/25 px-1 text-[9px] font-bold">RETARD</span>
                      )}
                      {it.dueBadge && w > 90 && it.tone !== 'late' && (
                        <span className="relative ml-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-black/25 text-[10px] font-bold" title="Reste à payer">
                          €
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}

        {rows.length === 0 && (
          <div className="sticky left-0 px-6 py-16 text-center text-sm text-ink/50" style={{ width: Math.min(width || 600, left + trackW) }}>
            Aucun véhicule ne correspond aux filtres.
          </div>
        )}
      </div>
    </div>
  )
}

