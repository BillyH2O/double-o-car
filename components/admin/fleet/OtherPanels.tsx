"use client"

import Link from 'next/link'
import { useState } from 'react'
import { bookingTone, isPickedUp, isReturned } from '@/lib/fleet/status'
import type { FleetBlock, FleetBooking, FleetKpis, FleetVehicle, Selection } from './types'
import { addDays, fmtDateTime, fmtTime, fromLocalInput, startOfDay, toLocalInput } from './utils'
import { Btn, Drawer, ErrorNote, Field, Row, Section, StatusChip, inputCls } from './ui'

type Mutate = (url: string, method: 'POST' | 'PATCH' | 'DELETE', body?: unknown) => Promise<string | null>

const BLOCK_REASONS = ['Maintenance', 'Entretien / vidange', 'Réparation', 'Sinistre', 'Contrôle technique', 'Nettoyage', 'Usage interne']

/* ------------------------------------------------------------------ véhicule */

export function VehiclePanel({ vehicle: v, bookings, blocks, options, now, mutate, onClose, onSelect }: {
  vehicle: FleetVehicle
  bookings: FleetBooking[]
  blocks: FleetBlock[]
  options: { categories: string[]; agencies: string[] }
  now: number
  mutate: Mutate
  onClose: () => void
  onSelect: (s: Selection) => void
}) {
  const [edit, setEdit] = useState({ licensePlate: v.licensePlate ?? '', category: v.category ?? '', agency: v.agency ?? '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const dirty = edit.licensePlate !== (v.licensePlate ?? '') || edit.category !== (v.category ?? '') || edit.agency !== (v.agency ?? '')

  const save = async (body: Record<string, unknown>) => {
    setBusy(true)
    setError(null)
    const err = await mutate(`/api/admin/fleet/vehicles/${v.id}`, 'PATCH', body)
    setBusy(false)
    if (err) setError(err)
    else {
      setSaved(true)
      setTimeout(() => setSaved(false), 1800)
    }
  }

  const upcoming = bookings
    .filter((b) => b.vehicleId === v.id && !isReturned(b))
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
  const vehicleBlocks = blocks.filter((p) => p.vehicleId === v.id && new Date(p.endDate).getTime() > now)

  return (
    <Drawer
      onClose={onClose}
      title={`${v.brand} ${v.model}`}
      subtitle={
        <span className="flex flex-wrap items-center gap-2">
          <StatusChip tone={v.state.tone} />
          {v.licensePlate && <span className="font-mono text-xs text-white/60">{v.licensePlate}</span>}
        </span>
      }
      footer={
        <div className="grid grid-cols-2 gap-2">
          <Btn onClick={() => onSelect({ kind: 'new-booking', vehicleId: v.id })}>Nouvelle réservation</Btn>
          <Btn variant="ghost" onClick={() => onSelect({ kind: 'new-block', vehicleId: v.id })}>Bloquer le véhicule</Btn>
        </div>
      }
    >
      <ErrorNote message={error} />
      {v.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={v.image} alt="" className="mb-4 h-36 w-full rounded-2xl bg-white/5 object-contain" />
      )}

      <Section title="Fiche flotte" action={saved ? <span className="text-xs text-emerald-300">Enregistré</span> : undefined}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            save(edit)
          }}
        >
          <Field label="Immatriculation">
            <input className={`${inputCls} font-mono uppercase`} value={edit.licensePlate} onChange={(e) => setEdit({ ...edit, licensePlate: e.target.value })} placeholder="12345-A-6" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Catégorie">
              <input className={inputCls} list="fleet-categories" value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })} placeholder="Citadine, SUV…" />
            </Field>
            <Field label="Agence">
              <input className={inputCls} list="fleet-agencies" value={edit.agency} onChange={(e) => setEdit({ ...edit, agency: e.target.value })} placeholder="Marrakech…" />
            </Field>
          </div>
          <datalist id="fleet-categories">{options.categories.map((c) => <option key={c} value={c} />)}</datalist>
          <datalist id="fleet-agencies">{options.agencies.map((c) => <option key={c} value={c} />)}</datalist>
          {dirty && <Btn type="submit" disabled={busy} className="w-full">Enregistrer</Btn>}
        </form>
      </Section>

      <Section title="Mise en location">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="text-white/70">
            {v.isAvailable ? 'Le véhicule est proposé à la location sur le site.' : 'Le véhicule est retiré de la location (hors service).'}
          </span>
          <Btn variant={v.isAvailable ? 'danger' : 'success'} disabled={busy} onClick={() => save({ isAvailable: !v.isAvailable })}>
            {v.isAvailable ? 'Mettre hors service' : 'Remettre en service'}
          </Btn>
        </div>
      </Section>

      <Section title={`Réservations à venir (${upcoming.length})`}>
        {upcoming.length === 0 && <p className="text-sm text-white/50">Aucune réservation à venir sur la période chargée.</p>}
        <ul className="divide-y divide-white/[0.07]">
          {upcoming.map((b) => (
            <li key={b.id}>
              <button type="button" onClick={() => onSelect({ kind: 'booking', id: b.id })} className="flex w-full items-center justify-between gap-3 py-2 text-left text-sm hover:text-white">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{b.customer.name || 'Client sans nom'}</span>
                  <span className="block text-xs text-white/50">{fmtDateTime(b.startDate)} → {fmtDateTime(b.endDate)}</span>
                </span>
                <StatusChip tone={bookingTone(b, now)} />
              </button>
            </li>
          ))}
        </ul>
      </Section>

      {vehicleBlocks.length > 0 && (
        <Section title="Immobilisations">
          <ul className="divide-y divide-white/[0.07]">
            {vehicleBlocks.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => onSelect({ kind: 'block', id: p.id })} className="flex w-full items-center justify-between gap-3 py-2 text-left text-sm">
                  <span>
                    <span className="block font-medium">{p.reason || 'Indisponible'}</span>
                    <span className="block text-xs text-white/50">{fmtDateTime(p.startDate)} → {fmtDateTime(p.endDate)}</span>
                  </span>
                  <StatusChip tone="blocked" label="Bloqué" />
                </button>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Link href={`/admin/vehicles/${v.id}`} className="block text-center text-sm text-white/60 underline decoration-white/30 underline-offset-2 hover:text-white">
        Modifier la fiche complète du véhicule
      </Link>
    </Drawer>
  )
}

/* ------------------------------------------------------------- blocage */

export function BlockForm({ vehicle, start, mutate, onClose, onDone }: {
  vehicle: FleetVehicle
  start?: Date
  mutate: Mutate
  onClose: () => void
  onDone: () => void
}) {
  const s0 = start ?? new Date()
  const [form, setForm] = useState({
    start: toLocalInput(s0),
    end: toLocalInput(addDays(startOfDay(s0), 2)),
    reason: 'Maintenance',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const err = await mutate('/api/admin/fleet/blocks', 'POST', {
      vehicleId: vehicle.id,
      startDate: fromLocalInput(form.start),
      endDate: fromLocalInput(form.end),
      reason: form.reason,
    })
    setBusy(false)
    if (err) setError(err)
    else onDone()
  }

  return (
    <Drawer
      onClose={onClose}
      title="Bloquer le véhicule"
      subtitle={`${vehicle.brand} ${vehicle.model}${vehicle.licensePlate ? ` · ${vehicle.licensePlate}` : ''}`}
      footer={
        <div className="flex gap-2">
          <Btn type="submit" form="fleet-block-form" disabled={busy} className="flex-1">{busy ? 'Vérification…' : 'Bloquer'}</Btn>
          <Btn variant="ghost" onClick={onClose} disabled={busy}>Annuler</Btn>
        </div>
      }
    >
      <form id="fleet-block-form" onSubmit={submit} className="space-y-4">
        <ErrorNote message={error} />
        <p className="text-sm text-white/60">Le véhicule n&apos;est plus réservable sur cette période, ni sur le site ni depuis le planning.</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Du"><input type="datetime-local" className={inputCls} value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} required /></Field>
          <Field label="Au"><input type="datetime-local" className={inputCls} value={form.end} min={form.start} onChange={(e) => setForm({ ...form, end: e.target.value })} required /></Field>
        </div>
        <Field label="Motif">
          <input className={inputCls} list="fleet-block-reasons" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          <datalist id="fleet-block-reasons">{BLOCK_REASONS.map((r) => <option key={r} value={r} />)}</datalist>
        </Field>
        <div className="flex flex-wrap gap-1.5">
          {BLOCK_REASONS.map((r) => (
            <button key={r} type="button" onClick={() => setForm({ ...form, reason: r })}
              className={`rounded-full px-2.5 py-1 text-xs ring-1 ring-inset transition-colors ${form.reason === r ? 'bg-white text-[#0a1640] ring-white' : 'bg-white/[0.06] text-white/70 ring-white/10 hover:bg-white/10'}`}>
              {r}
            </button>
          ))}
        </div>
      </form>
    </Drawer>
  )
}

export function BlockPanel({ block, vehicle, mutate, onClose, onSelect }: {
  block: FleetBlock
  vehicle: FleetVehicle | undefined
  mutate: Mutate
  onClose: () => void
  onSelect: (s: Selection) => void
}) {
  const [end, setEnd] = useState(toLocalInput(block.endDate))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const act = async (method: 'PATCH' | 'DELETE', body?: unknown) => {
    setBusy(true)
    setError(null)
    const err = await mutate(`/api/admin/fleet/blocks/${block.id}`, method, body)
    setBusy(false)
    if (err) setError(err)
    else if (method === 'DELETE') onClose()
  }

  return (
    <Drawer
      onClose={onClose}
      title={block.reason || (block.isFormalBooking ? 'Réservation en agence' : 'Indisponible')}
      subtitle={<StatusChip tone={block.isFormalBooking ? 'upcoming' : 'blocked'} label={block.isFormalBooking ? 'Réservation présentielle' : 'Immobilisation'} />}
      footer={
        <Btn variant="danger" className="w-full" disabled={busy} onClick={() => window.confirm('Supprimer cette période ? Le véhicule redevient réservable.') && act('DELETE')}>
          {block.isFormalBooking ? 'Supprimer la période' : 'Débloquer le véhicule'}
        </Btn>
      }
    >
      <ErrorNote message={error} />
      <Section title="Période">
        <Row label="Véhicule">
          {vehicle ? (
            <button type="button" className="underline decoration-white/30 underline-offset-2" onClick={() => onSelect({ kind: 'vehicle', id: vehicle.id })}>
              {vehicle.brand} {vehicle.model}
            </button>
          ) : '—'}
        </Row>
        <Row label="Du">{fmtDateTime(block.startDate)}</Row>
        <Row label="Au">{fmtDateTime(block.endDate)}</Row>
      </Section>
      <Section title="Changer la fin">
        <div className="flex gap-2">
          <input type="datetime-local" className={inputCls} value={end} min={toLocalInput(block.startDate)} onChange={(e) => setEnd(e.target.value)} />
          <Btn disabled={busy || end === toLocalInput(block.endDate)} onClick={() => act('PATCH', { endDate: fromLocalInput(end) })}>OK</Btn>
        </div>
      </Section>
    </Drawer>
  )
}

/* ------------------------------------------------------- mouvements du jour */

export function TodayPanel({ kpis, bookings, vehicles, now, onClose, onSelect }: {
  kpis: FleetKpis
  bookings: FleetBooking[]
  vehicles: FleetVehicle[]
  now: number
  onClose: () => void
  onSelect: (s: Selection) => void
}) {
  const byId = new Map(bookings.map((b) => [b.id, b]))
  const vehicleOf = (id: string) => vehicles.find((v) => v.id === id)
  const departures = kpis.todayDepartureIds.map((id) => byId.get(id)).filter(Boolean) as FleetBooking[]
  const returns = kpis.todayReturnIds.map((id) => byId.get(id)).filter(Boolean) as FleetBooking[]
  const late = bookings.filter((b) => bookingTone(b, now) === 'late')

  const list = (items: FleetBooking[], kind: 'dep' | 'ret' | 'late') => (
    <ul className="divide-y divide-white/[0.07]">
      {items.length === 0 && <li className="py-2 text-sm text-white/45">Rien de prévu.</li>}
      {items
        .sort((a, b) => (kind === 'dep' ? a.startDate.localeCompare(b.startDate) : a.endDate.localeCompare(b.endDate)))
        .map((b) => {
          const v = vehicleOf(b.vehicleId)
          const done = kind === 'dep' ? isPickedUp(b) : kind === 'ret' ? isReturned(b) : false
          return (
            <li key={b.id}>
              <button type="button" onClick={() => onSelect({ kind: 'booking', id: b.id })} className="flex w-full items-center gap-3 py-2.5 text-left">
                <span className="w-12 shrink-0 font-mono text-sm tabular-nums text-white/70">
                  {kind === 'dep' ? fmtTime(b.startDate) : kind === 'ret' ? fmtTime(b.endDate) : fmtTime(b.endDate)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-sm font-medium ${done ? 'text-white/45 line-through' : ''}`}>{b.customer.name || 'Client sans nom'}</span>
                  <span className="block truncate text-xs text-white/50">
                    {v ? `${v.licensePlate ? `${v.licensePlate} · ` : ''}${v.brand} ${v.model}` : b.vehicleLabel}
                    {kind === 'late' && ` · prévu ${fmtDateTime(b.endDate)}`}
                  </span>
                </span>
                {done ? <StatusChip tone="available" label="Fait" /> : <StatusChip tone={bookingTone(b, now)} />}
              </button>
            </li>
          )
        })}
    </ul>
  )

  return (
    <Drawer onClose={onClose} title="Mouvements du jour" subtitle={new Date(now).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}>
      {late.length > 0 && <Section title={`En retard (${late.length})`}>{list(late, 'late')}</Section>}
      <Section title={`Départs (${kpis.departuresDone}/${departures.length})`}>{list(departures, 'dep')}</Section>
      <Section title={`Retours (${kpis.returnsDone}/${returns.length})`}>{list(returns, 'ret')}</Section>
    </Drawer>
  )
}
