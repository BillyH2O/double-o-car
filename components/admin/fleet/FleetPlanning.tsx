"use client"

import { useCallback, useEffect, useMemo, useState } from 'react'
import { TONE_LABELS, type FleetTone } from '@/lib/fleet/status'
import { FleetKpis } from './FleetKpis'
import { FleetTimeline } from './FleetTimeline'
import { BookingPanel } from './BookingPanel'
import { BookingForm } from './BookingForm'
import { BlockForm, BlockPanel, TodayPanel, VehiclePanel } from './OtherPanels'
import { useFleet } from './useFleet'
import type { FleetFilters, Selection, ViewMode } from './types'
import { TONE_STYLES, rangeLabel, shiftAnchor, toLocalInput, viewRange } from './utils'
import { inputCls } from './ui'

const EMPTY_FILTERS: FleetFilters = { vehicle: '', customer: '', category: '', agency: '', status: '' }
const LEGEND: FleetTone[] = ['available', 'rented', 'upcoming', 'blocked', 'pending']
const VIEWS: { id: ViewMode; label: string }[] = [
  { id: 'day', label: 'Jour' },
  { id: 'week', label: 'Semaine' },
  { id: 'month', label: 'Mois' },
]

export function FleetPlanning() {
  // Vue mémorisée ; semaine par défaut sur petit écran (rendu uniquement côté client, après la vérification admin)
  const [view, setView] = useState<ViewMode>(() => {
    if (typeof window === 'undefined') return 'month'
    const saved = window.localStorage.getItem('fleet-view') as ViewMode | null
    if (saved && VIEWS.some((v) => v.id === saved)) return saved
    return window.innerWidth < 640 ? 'week' : 'month'
  })
  const [anchor, setAnchor] = useState(() => new Date())
  const [filters, setFilters] = useState<FleetFilters>(EMPTY_FILTERS)
  const [showFilters, setShowFilters] = useState(false)
  const [selection, setSelection] = useState<Selection>(null)

  const changeView = (v: ViewMode) => {
    setView(v)
    window.localStorage.setItem('fleet-view', v)
  }

  const { from, to } = useMemo(() => viewRange(view, anchor), [view, anchor])
  const { data, error, loading, syncedAt, mutate } = useFleet(from, to)

  // Horloge locale : la ligne "aujourd'hui" avance sans attendre le prochain rechargement
  const [tick, setTick] = useState(() => Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setTick(Date.now()), 30_000)
    return () => window.clearInterval(t)
  }, [])
  const now = Math.max(tick, syncedAt ?? 0)

  const vehicles = useMemo(() => data?.vehicles ?? [], [data])
  const bookings = useMemo(() => data?.bookings ?? [], [data])
  const blocks = useMemo(() => data?.blocks ?? [], [data])

  const visibleVehicles = useMemo(() => {
    const vq = filters.vehicle.trim().toLowerCase()
    const cq = filters.customer.trim().toLowerCase()
    const customerVehicles = cq
      ? new Set(
          bookings
            .filter((b) =>
              [b.customer.name, b.customer.phone, b.customer.email, b.contractNumber]
                .filter(Boolean)
                .some((s) => s!.toLowerCase().includes(cq))
            )
            .map((b) => b.vehicleId)
        )
      : null
    return vehicles.filter((v) => {
      if (vq && !`${v.licensePlate ?? ''} ${v.brand} ${v.model}`.toLowerCase().includes(vq)) return false
      if (customerVehicles && !customerVehicles.has(v.id)) return false
      if (filters.category && v.category !== filters.category) return false
      if (filters.agency && v.agency !== filters.agency) return false
      if (filters.status) {
        const tone = v.state.tone
        if (filters.status === 'rented' ? tone !== 'rented' && tone !== 'late' : tone !== filters.status) return false
      }
      return true
    })
  }, [vehicles, bookings, filters])

  const activeFilters = Object.values(filters).filter(Boolean).length
  const close = useCallback(() => setSelection(null), [])
  const setFilter = (k: keyof FleetFilters) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFilters((f) => ({ ...f, [k]: e.target.value }))

  const sel = selection
  const selectedBooking = sel && (sel.kind === 'booking' || sel.kind === 'edit-booking') ? bookings.find((b) => b.id === sel.id) : undefined
  const selectedVehicleId = sel?.kind === 'vehicle' ? sel.id : sel?.kind === 'new-block' ? sel.vehicleId : undefined
  const selectedVehicle = selectedVehicleId ? vehicles.find((v) => v.id === selectedVehicleId) : undefined

  return (
    <div className="fleet-planning space-y-4 sm:space-y-5">
      <div className="fleet-kpis">
      <FleetKpis
        kpis={data?.kpis}
        activeStatus={filters.status}
        onStatus={(status) => setFilters((f) => ({ ...f, status }))}
        onToday={() => setSelection({ kind: 'today' })}
      />
      </div>

      {/* Barre d'outils */}
      <div className="fleet-toolbar flex flex-col gap-3 rounded-2xl bg-tint/[0.04] p-2.5 ring-1 ring-tint/[0.08] lg:flex-row lg:items-center">
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="flex rounded-xl bg-tint/10 p-1 ring-1 ring-inset ring-tint/10">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => changeView(v.id)}
                className={`rounded-lg px-2.5 py-1.5 text-sm font-semibold transition-colors sm:px-3 ${view === v.id ? 'bg-[#003CF0] text-white shadow' : 'text-white/60 hover:text-white'}`}
              >
                {v.label}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-1 lg:ml-2">
            <NavBtn label="Précédent" onClick={() => setAnchor((a) => shiftAnchor(view, a, -1))} d="M15 6l-6 6 6 6" />
            <button
              type="button"
              onClick={() => setAnchor(new Date())}
              className="rounded-lg px-2.5 py-1.5 text-sm font-semibold text-ink/80 ring-1 ring-inset ring-tint/15 hover:bg-tint/10"
            >
              <span className="sm:hidden">Auj.</span>
              <span className="hidden sm:inline">Aujourd&apos;hui</span>
            </button>
            <NavBtn label="Suivant" onClick={() => setAnchor((a) => shiftAnchor(view, a, 1))} d="M9 6l6 6-6 6" />
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-2 lg:flex-1">
          <h2 className="min-w-0 truncate text-base font-semibold capitalize text-ink sm:text-lg">{rangeLabel(view, from, to)}</h2>
          <div className="relative h-9 w-9 shrink-0">
            <button
              type="button"
              title="Aller à une date"
              aria-label="Aller à une date"
              onClick={(e) => {
                const input = e.currentTarget.nextElementSibling as HTMLInputElement | null
                try { input?.showPicker() } catch { input?.focus(); input?.click() }
              }}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-ink/75 ring-1 ring-inset ring-tint/15 transition-colors hover:bg-tint/10 hover:text-ink"
            >
              <svg className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden>
                <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
                <path strokeLinecap="round" d="M3.5 10h17M8 3v4M16 3v4" />
                <circle cx="12" cy="15" r="1.3" fill="currentColor" stroke="none" />
              </svg>
            </button>
            <input
              type="date"
              tabIndex={-1}
              aria-hidden
              className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
              value={toLocalInput(anchor).slice(0, 10)}
              onChange={(e) => e.target.value && setAnchor(new Date(`${e.target.value}T12:00`))}
            />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 lg:ml-auto">
          <span className="fleet-sync contents"><SyncBadge syncedAt={syncedAt} error={error} loading={loading} /></span>
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold ring-1 ring-inset transition-colors ${
              showFilters || activeFilters ? 'bg-tint/15 text-ink ring-tint/25' : 'text-ink/75 ring-tint/15 hover:bg-tint/10'
            }`}
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" d="M4 6h16M7 12h10M10 18h4" /></svg>
            Filtres{activeFilters ? ` (${activeFilters})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setSelection({ kind: 'new-booking' })}
            className="flex items-center gap-1.5 rounded-xl bg-[#003CF0] px-3.5 py-2 text-sm font-semibold text-white shadow-[0_6px_20px_-6px_rgba(0,60,240,0.9)] hover:bg-[#1f55ff]"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" d="M12 5v14M5 12h14" /></svg>
            Réservation
          </button>
        </div>
      </div>

      {/* Filtres */}
      {showFilters && (
        <div className="grid grid-cols-1 gap-2.5 rounded-2xl bg-tint/[0.04] p-3 ring-1 ring-tint/[0.08] sm:grid-cols-2 lg:grid-cols-6">
          <input className={inputCls} placeholder="Véhicule ou immatriculation" value={filters.vehicle} onChange={setFilter('vehicle')} />
          <input className={inputCls} placeholder="Client (nom, tél., contrat)" value={filters.customer} onChange={setFilter('customer')} />
          <select className={inputCls} value={filters.category} onChange={setFilter('category')}>
            <option value="">Toutes catégories</option>
            {data?.options.categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className={inputCls} value={filters.status} onChange={setFilter('status')}>
            <option value="">Tous statuts</option>
            {(['available', 'rented', 'upcoming', 'blocked'] as FleetTone[]).map((t) => (
              <option key={t} value={t}>{TONE_LABELS[t]}</option>
            ))}
          </select>
          <select className={inputCls} value={filters.agency} onChange={setFilter('agency')} disabled={!data?.options.agencies.length}>
            <option value="">{data?.options.agencies.length ? 'Toutes agences' : 'Agence unique'}</option>
            {data?.options.agencies.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button
            type="button"
            onClick={() => setFilters(EMPTY_FILTERS)}
            disabled={!activeFilters}
            className="rounded-xl px-3 py-2.5 text-sm font-semibold text-ink/70 ring-1 ring-inset ring-tint/15 hover:bg-tint/10 disabled:opacity-40"
          >
            Réinitialiser
          </button>
        </div>
      )}

      {error && !data && (
        <div className="rounded-2xl bg-red-500/15 p-4 text-sm text-red-200 ring-1 ring-red-400/30">Impossible de charger le planning : {error}</div>
      )}

      {data ? (
        <FleetTimeline
          view={view}
          from={from}
          to={to}
          now={now}
          vehicles={visibleVehicles}
          bookings={bookings}
          blocks={blocks}
          customerQuery={filters.customer}
          selected={selection}
          onSelect={setSelection}
        />
      ) : (
        !error && <div className="h-[420px] animate-pulse rounded-2xl bg-tint/[0.04] ring-1 ring-tint/10" />
      )}

      {/* Légende */}
      <div className="fleet-legend flex flex-wrap items-center gap-x-4 gap-y-2 px-1 text-xs text-ink/60">
        {LEGEND.map((t) => (
          <span key={t} className="flex items-center gap-1.5">
            <span className={`h-3 w-5 rounded ${t === 'available' ? 'bg-emerald-500' : TONE_STYLES[t].block.split(' ').filter((c) => c.startsWith('bg-') || c.startsWith('fleet-')).join(' ')}`} />
            {TONE_LABELS[t]}
          </span>
        ))}
        <span className="flex items-center gap-1.5"><span className="h-3 w-0.5 bg-rose-500" /> Maintenant</span>
        <span className="hidden sm:inline text-ink/40">· Cliquez une case vide pour réserver, un nom de véhicule pour sa fiche.</span>
      </div>

      {/* Panneaux */}
      {data && sel?.kind === 'booking' && selectedBooking && (
        <BookingPanel
          booking={selectedBooking}
          vehicle={vehicles.find((v) => v.id === selectedBooking.vehicleId)}
          now={now}
          mutate={mutate}
          onClose={close}
          onSelect={setSelection}
        />
      )}
      {data && sel?.kind === 'edit-booking' && selectedBooking && (
        <BookingForm
          vehicles={vehicles}
          booking={selectedBooking}
          mutate={mutate}
          onClose={() => setSelection({ kind: 'booking', id: selectedBooking.id })}
          onDone={() => setSelection({ kind: 'booking', id: selectedBooking.id })}
        />
      )}
      {data && sel?.kind === 'new-booking' && (
        <BookingForm
          vehicles={vehicles}
          defaults={{ vehicleId: sel.vehicleId, start: sel.start, end: sel.end }}
          mutate={mutate}
          onClose={close}
          onDone={close}
        />
      )}
      {data && sel?.kind === 'vehicle' && selectedVehicle && (
        <VehiclePanel
          vehicle={selectedVehicle}
          bookings={bookings}
          blocks={blocks}
          options={data.options}
          now={now}
          mutate={mutate}
          onClose={close}
          onSelect={setSelection}
        />
      )}
      {data && sel?.kind === 'new-block' && selectedVehicle && (
        <BlockForm
          vehicle={selectedVehicle}
          start={sel.start}
          mutate={mutate}
          onClose={() => setSelection({ kind: 'vehicle', id: selectedVehicle.id })}
          onDone={() => setSelection({ kind: 'vehicle', id: selectedVehicle.id })}
        />
      )}
      {data && sel?.kind === 'block' && (() => {
        const block = blocks.find((p) => p.id === sel.id)
        return block ? (
          <BlockPanel block={block} vehicle={vehicles.find((v) => v.id === block.vehicleId)} mutate={mutate} onClose={close} onSelect={setSelection} />
        ) : null
      })()}
      {data && sel?.kind === 'today' && (
        <TodayPanel kpis={data.kpis} bookings={bookings} vehicles={vehicles} now={now} onClose={close} onSelect={setSelection} />
      )}
    </div>
  )
}

function NavBtn({ label, onClick, d }: { label: string; onClick: () => void; d: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="rounded-lg p-2 text-ink/80 ring-1 ring-inset ring-tint/15 hover:bg-tint/10">
      <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d={d} /></svg>
    </button>
  )
}

function SyncBadge({ syncedAt, error, loading }: { syncedAt: number | null; error: string | null; loading: boolean }) {
  const [clock, setClock] = useState(() => Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setClock(Date.now()), 5000)
    return () => window.clearInterval(t)
  }, [])
  const ago = syncedAt ? Math.round((Math.max(clock, syncedAt) - syncedAt) / 1000) : null
  return (
    <span className="mr-auto flex items-center gap-1.5 whitespace-nowrap text-xs text-ink/50 lg:mr-0" title="Le planning se met à jour automatiquement">
      <span className={`h-2 w-2 rounded-full ${error ? 'bg-red-400' : loading ? 'bg-yellow-300 animate-pulse' : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'}`} />
      <span className="lg:hidden xl:inline">
        {error ? 'Hors ligne' : ago === null ? 'Connexion…' : ago < 10 ? 'En direct' : `Mis à jour il y a ${ago < 60 ? `${ago} s` : `${Math.floor(ago / 60)} min`}`}
      </span>
    </span>
  )
}
