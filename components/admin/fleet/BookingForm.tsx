"use client"

import { useMemo, useState } from 'react'
import { DEPOSIT_LABELS, type DepositStatusValue } from '@/lib/fleet/status'
import type { FleetBooking, FleetVehicle } from './types'
import { addDays, fromLocalInput, money, rentalDays, startOfDay, toLocalInput } from './utils'
import { Btn, Drawer, ErrorNote, Field, inputCls } from './ui'

type Mutate = (url: string, method: 'POST' | 'PATCH' | 'DELETE', body?: unknown) => Promise<string | null>

interface Props {
  vehicles: FleetVehicle[]
  booking?: FleetBooking
  defaults?: { vehicleId?: string; start?: Date; end?: Date }
  mutate: Mutate
  onClose: () => void
  onDone: () => void
}

/** Création ou modification d'une réservation. Le serveur refuse tout chevauchement et le message s'affiche ici. */
export function BookingForm({ vehicles, booking, defaults, mutate, onClose, onDone }: Props) {
  const fallbackStart = useMemo(() => {
    const d = startOfDay(new Date())
    d.setHours(10, 0, 0, 0)
    return d
  }, [])

  const [form, setForm] = useState({
    vehicleId: booking?.vehicleId ?? defaults?.vehicleId ?? '',
    start: toLocalInput(booking?.startDate ?? defaults?.start ?? fallbackStart),
    end: toLocalInput(booking?.endDate ?? defaults?.end ?? addDays(fallbackStart, 3)),
    firstName: booking?.customer.firstName ?? '',
    lastName: booking?.customer.lastName ?? '',
    phone: booking?.customer.phone ?? '',
    email: booking?.customer.email ?? '',
    status: booking?.status === 'PENDING' ? 'PENDING' : 'CONFIRMED',
    totalPrice: booking ? String(booking.totalPrice) : '',
    amountPaid: booking ? String(booking.amountPaid) : '',
    depositAmount: booking?.depositAmount != null ? String(booking.depositAmount) : '',
    depositStatus: (booking?.depositStatus ?? 'NONE') as string,
    pickupLocation: booking?.pickupLocation ?? '',
    dropoffLocation: booking?.dropoffLocation ?? '',
    notes: booking?.notes ?? '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }))

  const vehicle = vehicles.find((v) => v.id === form.vehicleId)
  const days = form.start && form.end ? rentalDays(form.start, form.end) : 0
  const suggested = vehicle ? Math.round(vehicle.pricePerDay * days * 100) / 100 : 0
  const pickedUp = Boolean(booking?.actualPickupAt)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const payload = {
      vehicleId: form.vehicleId,
      startDate: fromLocalInput(form.start),
      endDate: fromLocalInput(form.end),
      firstName: form.firstName,
      lastName: form.lastName,
      phone: form.phone,
      email: form.email,
      status: form.status,
      totalPrice: form.totalPrice || String(suggested),
      amountPaid: form.amountPaid || '0',
      depositAmount: form.depositAmount,
      depositStatus: form.depositStatus,
      pickupLocation: form.pickupLocation,
      dropoffLocation: form.dropoffLocation,
      notes: form.notes,
    }
    const err = booking
      ? await mutate(`/api/admin/fleet/bookings/${booking.id}`, 'PATCH', { action: 'update', ...payload })
      : await mutate('/api/admin/fleet/bookings', 'POST', payload)
    setBusy(false)
    if (err) setError(err)
    else onDone()
  }

  return (
    <Drawer
      onClose={onClose}
      title={booking ? 'Modifier la réservation' : 'Nouvelle réservation'}
      subtitle={booking ? booking.customer.name : 'Le véhicule est vérifié libre sur toute la période avant enregistrement.'}
      footer={
        <div className="flex gap-2">
          <Btn type="submit" form="fleet-booking-form" disabled={busy} className="flex-1">
            {busy ? 'Vérification…' : booking ? 'Enregistrer les modifications' : 'Créer la réservation'}
          </Btn>
          <Btn variant="ghost" onClick={onClose} disabled={busy}>Annuler</Btn>
        </div>
      }
    >
      <form id="fleet-booking-form" onSubmit={submit} className="space-y-4">
        <ErrorNote message={error} />

        <Field label="Véhicule">
          <select className={inputCls} value={form.vehicleId} onChange={set('vehicleId')} required disabled={pickedUp}>
            <option value="">Choisir un véhicule…</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.licensePlate ? `${v.licensePlate} — ` : ''}{v.brand} {v.model} ({money(v.pricePerDay)}/j)
              </option>
            ))}
          </select>
        </Field>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Départ">
            <input type="datetime-local" className={inputCls} value={form.start} onChange={set('start')} required disabled={pickedUp} />
          </Field>
          <Field label="Retour">
            <input type="datetime-local" className={inputCls} value={form.end} min={form.start} onChange={set('end')} required />
          </Field>
        </div>

        <fieldset className="space-y-3 rounded-2xl bg-white/[0.04] p-3.5 ring-1 ring-white/[0.08]">
          <legend className="px-1 text-[11px] font-semibold uppercase tracking-wider text-white/45">Client</legend>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Prénom"><input className={inputCls} value={form.firstName} onChange={set('firstName')} autoComplete="off" /></Field>
            <Field label="Nom"><input className={inputCls} value={form.lastName} onChange={set('lastName')} autoComplete="off" /></Field>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Téléphone"><input type="tel" className={inputCls} value={form.phone} onChange={set('phone')} autoComplete="off" /></Field>
            <Field label="E-mail"><input type="email" className={inputCls} value={form.email} onChange={set('email')} autoComplete="off" /></Field>
          </div>
        </fieldset>

        <fieldset className="space-y-3 rounded-2xl bg-white/[0.04] p-3.5 ring-1 ring-white/[0.08]">
          <legend className="px-1 text-[11px] font-semibold uppercase tracking-wider text-white/45">Tarif et paiement</legend>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Montant (€)" hint={vehicle ? `${days} j × ${money(vehicle.pricePerDay)} = ${money(suggested)}` : undefined}>
              <input type="number" step="0.01" min={0} className={inputCls} value={form.totalPrice} placeholder={String(suggested || '')} onChange={set('totalPrice')} />
            </Field>
            <Field label="Déjà encaissé (€)">
              <input type="number" step="0.01" min={0} className={inputCls} value={form.amountPaid} placeholder="0" onChange={set('amountPaid')} />
            </Field>
            <Field label="Caution (€)">
              <input type="number" step="0.01" min={0} className={inputCls} value={form.depositAmount} onChange={set('depositAmount')} />
            </Field>
            <Field label="Statut caution">
              <select className={inputCls} value={form.depositStatus} onChange={set('depositStatus')}>
                {(Object.entries(DEPOSIT_LABELS) as [DepositStatusValue, string][]).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </Field>
          </div>
        </fieldset>

        {!pickedUp && (
          <Field label="Statut">
            <div className="grid grid-cols-2 gap-2">
              {(['CONFIRMED', 'PENDING'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, status: s }))}
                  className={`rounded-xl px-3 py-2.5 text-sm font-semibold ring-1 ring-inset transition-colors ${
                    form.status === s
                      ? s === 'CONFIRMED' ? 'bg-orange-500 text-white ring-orange-400' : 'bg-yellow-300 text-yellow-950 ring-yellow-200'
                      : 'bg-white/[0.06] text-white/70 ring-white/10 hover:bg-white/10'
                  }`}
                >
                  {s === 'CONFIRMED' ? 'Confirmée' : 'En attente'}
                </button>
              ))}
            </div>
          </Field>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Lieu de départ"><input className={inputCls} value={form.pickupLocation} onChange={set('pickupLocation')} placeholder="Agence, aéroport…" /></Field>
          <Field label="Lieu de retour"><input className={inputCls} value={form.dropoffLocation} onChange={set('dropoffLocation')} /></Field>
        </div>
        <Field label="Notes">
          <textarea rows={3} className={inputCls} value={form.notes} onChange={set('notes')} />
        </Field>
      </form>
    </Drawer>
  )
}
