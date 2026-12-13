"use client"

import { useEffect, useMemo, useState } from 'react'
import { DEPOSIT_LABELS, type DepositStatusValue } from '@/lib/fleet/status'
import type { FleetBooking, FleetVehicle } from './types'
import { addDays, api, fromLocalInput, money, rentalDays, startOfDay, toLocalInput } from './utils'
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

type Availability = Record<string, { available: boolean; reason?: string }>

/**
 * Création ou modification d'une réservation.
 * On saisit d'abord les dates : la liste ne propose ensuite que les véhicules libres sur toute la période.
 * Le serveur refait le contrôle à l'enregistrement (deux admins en même temps) et le message s'affiche ici.
 */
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

  // Disponibilité de chaque véhicule sur la période saisie
  const startIso = fromLocalInput(form.start)
  const endIso = fromLocalInput(form.end)
  const datesValid = Boolean(startIso && endIso && startIso < endIso)
  const [avail, setAvail] = useState<{ key: string; data: Availability | null; error: string | null } | null>(null)
  const availKey = datesValid ? `${startIso}|${endIso}` : ''
  useEffect(() => {
    if (!availKey) return
    let cancelled = false
    const t = window.setTimeout(() => {
      const qs = new URLSearchParams({ start: startIso!, end: endIso! })
      if (booking) qs.set('excludeBookingId', booking.id)
      api<{ vehicles: Availability }>(`/api/admin/fleet/availability?${qs}`)
        .then((r) => !cancelled && setAvail({ key: availKey, data: r.vehicles, error: null }))
        .catch((e: Error) => !cancelled && setAvail({ key: availKey, data: null, error: e.message }))
    }, 250)
    return () => {
      cancelled = true
      window.clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availKey])
  const availability = avail && avail.key === availKey ? avail.data : null
  const checking = datesValid && (!avail || avail.key !== availKey)
  const isFree = (id: string) => availability?.[id]?.available !== false
  const freeVehicles = vehicles.filter((v) => isFree(v.id))
  const busyVehicles = vehicles.filter((v) => !isFree(v.id))
  const chosenBusy = form.vehicleId && availability ? availability[form.vehicleId]?.available === false : false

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
      subtitle={booking ? booking.customer.name : 'Choisissez les dates : seuls les véhicules libres sur toute la période sont proposés.'}
      footer={
        <div className="flex gap-2">
          <Btn type="submit" form="fleet-booking-form" disabled={busy || Boolean(chosenBusy)} className="flex-1">
            {busy ? 'Vérification…' : booking ? 'Enregistrer les modifications' : 'Créer la réservation'}
          </Btn>
          <Btn variant="ghost" onClick={onClose} disabled={busy}>Annuler</Btn>
        </div>
      }
    >
      <form id="fleet-booking-form" onSubmit={submit} className="space-y-4">
        <ErrorNote message={error} />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Départ">
            <input type="datetime-local" className={inputCls} value={form.start} onChange={set('start')} required disabled={pickedUp} />
          </Field>
          <Field label="Retour">
            <input type="datetime-local" className={inputCls} value={form.end} min={form.start} onChange={set('end')} required />
          </Field>
        </div>

        <Field
          label="Véhicule"
          hint={
            !datesValid
              ? 'Choisissez d’abord les dates de départ et de retour.'
              : checking
                ? 'Recherche des véhicules libres…'
                : availability
                  ? `${freeVehicles.length} véhicule${freeVehicles.length > 1 ? 's' : ''} libre${freeVehicles.length > 1 ? 's' : ''} sur cette période`
                  : undefined
          }
        >
          <select
            className={inputCls}
            value={form.vehicleId}
            onChange={set('vehicleId')}
            required
            disabled={pickedUp || !datesValid}
          >
            <option value="">{datesValid ? 'Choisir un véhicule libre…' : 'Dates d’abord'}</option>
            <optgroup label="Libres sur la période">
              {freeVehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.licensePlate ? `${v.licensePlate} — ` : ''}{v.brand} {v.model} ({money(v.pricePerDay)}/j)
                </option>
              ))}
            </optgroup>
            {busyVehicles.length > 0 && (
              <optgroup label="Déjà pris sur la période">
                {busyVehicles.map((v) => (
                  <option key={v.id} value={v.id} disabled={v.id !== form.vehicleId}>
                    {v.licensePlate ? `${v.licensePlate} — ` : ''}{v.brand} {v.model} — indisponible
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </Field>
        {avail?.error && avail.key === availKey && (
          <p className="text-xs text-amber-300">Disponibilités non vérifiées ({avail.error}). Le contrôle sera fait à l’enregistrement.</p>
        )}
        {chosenBusy && (
          <ErrorNote message={availability?.[form.vehicleId]?.reason ?? 'Ce véhicule est déjà pris sur cette période.'} />
        )}

        <fieldset className="space-y-3 rounded-2xl bg-tint/[0.04] p-3.5 ring-1 ring-tint/[0.08]">
          <legend className="px-1 text-[11px] font-semibold uppercase tracking-wider text-ink/45">Client</legend>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Prénom"><input className={inputCls} value={form.firstName} onChange={set('firstName')} autoComplete="off" /></Field>
            <Field label="Nom"><input className={inputCls} value={form.lastName} onChange={set('lastName')} autoComplete="off" /></Field>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Téléphone"><input type="tel" className={inputCls} value={form.phone} onChange={set('phone')} autoComplete="off" /></Field>
            <Field label="E-mail"><input type="email" className={inputCls} value={form.email} onChange={set('email')} autoComplete="off" /></Field>
          </div>
        </fieldset>

        <fieldset className="space-y-3 rounded-2xl bg-tint/[0.04] p-3.5 ring-1 ring-tint/[0.08]">
          <legend className="px-1 text-[11px] font-semibold uppercase tracking-wider text-ink/45">Tarif et paiement</legend>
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
                      : 'bg-tint/[0.06] text-ink/70 ring-tint/10 hover:bg-tint/10'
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
