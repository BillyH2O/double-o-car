"use client"

import { useState } from 'react'
import {
  DEPOSIT_LABELS,
  bookingTone,
  isPickedUp,
  isReturned,
  paymentState,
  type DepositStatusValue,
} from '@/lib/fleet/status'
import type { FleetBooking, FleetVehicle, Selection } from './types'
import { DAY, fmtDateTime, fromLocalInput, money, rentalDays, toLocalInput } from './utils'
import { Btn, Drawer, ErrorNote, Field, Row, Section, StatusChip, inputCls } from './ui'

type Mutate = (url: string, method: 'POST' | 'PATCH' | 'DELETE', body?: unknown) => Promise<string | null>
type Mode = null | 'pickup' | 'return' | 'extend' | 'payment'

interface Props {
  booking: FleetBooking
  vehicle: FleetVehicle | undefined
  now: number
  mutate: Mutate
  onClose: () => void
  onSelect: (s: Selection) => void
}

const DEPOSIT_OPTIONS = Object.entries(DEPOSIT_LABELS) as [DepositStatusValue, string][]

export function BookingPanel({ booking: b, vehicle, now, mutate, onClose, onSelect }: Props) {
  const [mode, setMode] = useState<Mode>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const tone = bookingTone(b, now)
  const pay = paymentState(b.totalPrice, b.amountPaid)
  const pickedUp = isPickedUp(b)
  const returned = isReturned(b)
  const days = rentalDays(b.startDate, b.endDate)
  const lateHours = tone === 'late' ? Math.floor((now - new Date(b.endDate).getTime()) / 3_600_000) : 0

  const run = async (body: Record<string, unknown>, after?: () => void) => {
    setBusy(true)
    setError(null)
    const err = await mutate(`/api/admin/fleet/bookings/${b.id}`, 'PATCH', body)
    setBusy(false)
    if (err) setError(err)
    else {
      setMode(null)
      after?.()
    }
  }

  const phoneDigits = b.customer.phone?.replace(/[^0-9]/g, '')

  return (
    <Drawer
      onClose={onClose}
      title={b.customer.name || 'Client sans nom'}
      subtitle={
        <span className="flex flex-wrap items-center gap-2">
          <StatusChip tone={tone} />
          {b.contractNumber && <span className="font-mono text-xs text-white/50">{b.contractNumber}</span>}
        </span>
      }
      footer={
        !returned && (
          <div className="flex flex-wrap gap-2">
            <Btn variant="ghost" onClick={() => onSelect({ kind: 'edit-booking', id: b.id })} disabled={busy}>
              Modifier
            </Btn>
            {!pickedUp && (
              <Btn
                variant="danger"
                disabled={busy}
                onClick={() => {
                  if (window.confirm('Annuler cette réservation ? Le véhicule redeviendra disponible sur ces dates.')) {
                    run({ action: 'cancel' }, onClose)
                  }
                }}
              >
                Annuler la réservation
              </Btn>
            )}
          </div>
        )
      }
    >
      <ErrorNote message={error} />

      {tone === 'late' && (
        <div className="mb-4 rounded-2xl bg-red-500/15 p-3.5 text-sm text-red-100 ring-1 ring-inset ring-red-400/40">
          <strong>Retard de restitution</strong> : retour prévu {fmtDateTime(b.endDate)}, soit{' '}
          {lateHours >= 24 ? `${Math.floor(lateHours / 24)} j ${lateHours % 24} h` : `${lateHours} h`} de retard.
        </div>
      )}

      {/* Actions principales selon l'étape de la location */}
      {!returned && mode === null && (
        <div className="mb-5 grid grid-cols-2 gap-2">
          {b.status === 'PENDING' && (
            <Btn variant="warning" className="col-span-2" disabled={busy} onClick={() => run({ action: 'confirm' })}>
              Confirmer la réservation
            </Btn>
          )}
          {!pickedUp && (
            <Btn variant="primary" className="col-span-2" disabled={busy} onClick={() => setMode('pickup')}>
              Enregistrer le départ
            </Btn>
          )}
          {pickedUp && (
            <Btn variant="success" className="col-span-2" disabled={busy} onClick={() => setMode('return')}>
              Enregistrer le retour
            </Btn>
          )}
          <Btn variant="ghost" disabled={busy} onClick={() => setMode('extend')}>Prolonger</Btn>
          <Btn variant="ghost" disabled={busy} onClick={() => setMode('payment')}>Paiement / caution</Btn>
        </div>
      )}
      {returned && mode === null && (
        <div className="mb-5">
          <Btn variant="ghost" className="w-full" onClick={() => setMode('payment')}>Paiement / caution</Btn>
        </div>
      )}

      {mode === 'pickup' && (
        <MovementForm
          title="Départ du véhicule"
          cta="Valider le départ"
          defaultDeposit={b.depositStatus === 'NONE' || b.depositStatus === 'PENDING' ? (b.depositAmount ? 'HELD' : b.depositStatus) : b.depositStatus}
          busy={busy}
          onCancel={() => setMode(null)}
          onSubmit={(v) => run({ action: 'pickup', ...v })}
        />
      )}
      {mode === 'return' && (
        <MovementForm
          title="Retour du véhicule"
          cta="Valider le retour"
          defaultDeposit={b.depositStatus === 'HELD' ? 'RELEASED' : b.depositStatus}
          busy={busy}
          mileageMin={b.mileageOut ?? undefined}
          onCancel={() => setMode(null)}
          onSubmit={(v) => run({ action: 'return', ...v })}
        />
      )}
      {mode === 'extend' && (
        <ExtendForm booking={b} pricePerDay={vehicle?.pricePerDay ?? 0} busy={busy} onCancel={() => setMode(null)} onSubmit={(v) => run({ action: 'extend', ...v })} />
      )}
      {mode === 'payment' && (
        <PaymentForm booking={b} busy={busy} onCancel={() => setMode(null)} onSubmit={(v) => run({ action: 'payment', ...v })} />
      )}

      <Section title="Client">
        <Row label="Nom">{b.customer.name || '—'}</Row>
        <Row label="Téléphone">
          {b.customer.phone ? <a className="underline decoration-white/30 underline-offset-2" href={`tel:${b.customer.phone}`}>{b.customer.phone}</a> : '—'}
        </Row>
        <Row label="E-mail">
          {b.customer.email ? <a className="break-all underline decoration-white/30 underline-offset-2" href={`mailto:${b.customer.email}`}>{b.customer.email}</a> : '—'}
        </Row>
        {phoneDigits && (
          <a
            href={`https://wa.me/${phoneDigits}`}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 ring-1 ring-inset ring-emerald-400/30 hover:bg-emerald-500/25"
          >
            Écrire sur WhatsApp
          </a>
        )}
      </Section>

      <Section title="Location">
        <Row label="Véhicule">
          <button type="button" className="underline decoration-white/30 underline-offset-2" onClick={() => onSelect({ kind: 'vehicle', id: b.vehicleId })}>
            {b.vehicleLabel}
          </button>
          {b.licensePlate && <span className="ml-1 font-mono text-white/60">· {b.licensePlate}</span>}
        </Row>
        <Row label="Départ prévu">{fmtDateTime(b.startDate)}</Row>
        <Row label="Retour prévu">{fmtDateTime(b.endDate)}</Row>
        <Row label="Durée">{days} jour{days > 1 ? 's' : ''}</Row>
        <Row label="Départ effectif">{b.actualPickupAt ? fmtDateTime(b.actualPickupAt) : <span className="text-white/40">pas encore</span>}</Row>
        <Row label="Retour effectif">{b.actualReturnAt ? fmtDateTime(b.actualReturnAt) : <span className="text-white/40">pas encore</span>}</Row>
        {(b.pickupLocation || b.dropoffLocation) && (
          <>
            <Row label="Lieu de départ">{b.pickupLocation || '—'}</Row>
            <Row label="Lieu de retour">{b.dropoffLocation || b.pickupLocation || '—'}</Row>
          </>
        )}
      </Section>

      <Section title="Paiement">
        <Row label="Montant de la location">{money(b.totalPrice)}</Row>
        <Row label="Encaissé">{money(b.amountPaid)}</Row>
        <Row label="Reste à payer">
          <span className={pay.remaining > 0 ? 'text-orange-300' : 'text-emerald-300'}>{money(pay.remaining)}</span>
        </Row>
        <Row label="Statut">
          <span className={pay.tone === 'paid' ? 'text-emerald-300' : pay.tone === 'partial' ? 'text-yellow-200' : 'text-orange-300'}>{pay.label}</span>
        </Row>
        <div className="my-2 border-t border-white/10" />
        <Row label="Caution">{b.depositAmount !== null ? money(b.depositAmount) : '—'}</Row>
        <Row label="Statut de la caution">{DEPOSIT_LABELS[b.depositStatus as DepositStatusValue] ?? b.depositStatus}</Row>
      </Section>

      <Section title="Contrat">
        <Row label="N° de contrat">{b.contractNumber ? <span className="font-mono">{b.contractNumber}</span> : '—'}</Row>
        <Row label="Origine">{b.source === 'stripe' ? 'Site web (paiement en ligne)' : 'Saisie admin / agence'}</Row>
        <Row label="Créée le">{fmtDateTime(b.createdAt)}</Row>
        <Row label="Km au départ">{b.mileageOut != null ? `${b.mileageOut.toLocaleString('fr-FR')} km` : '—'}</Row>
        <Row label="Km au retour">{b.mileageIn != null ? `${b.mileageIn.toLocaleString('fr-FR')} km` : '—'}</Row>
        {b.mileageIn != null && b.mileageOut != null && (
          <Row label="Distance parcourue">{(b.mileageIn - b.mileageOut).toLocaleString('fr-FR')} km</Row>
        )}
        {b.notes && <p className="mt-2 whitespace-pre-wrap rounded-xl bg-white/5 p-2.5 text-sm text-white/80">{b.notes}</p>}
      </Section>
    </Drawer>
  )
}

function MovementForm({ title, cta, defaultDeposit, busy, mileageMin, onCancel, onSubmit }: {
  title: string
  cta: string
  defaultDeposit: string
  busy: boolean
  mileageMin?: number
  onCancel: () => void
  onSubmit: (v: { at: string | null; mileage: string; depositStatus: string }) => void
}) {
  const [at, setAt] = useState(toLocalInput(new Date()))
  const [mileage, setMileage] = useState('')
  const [deposit, setDeposit] = useState(defaultDeposit)
  return (
    <form
      className="mb-5 space-y-3 rounded-2xl bg-[#003CF0]/15 p-4 ring-1 ring-inset ring-[#3b6bff]/40"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit({ at: fromLocalInput(at), mileage, depositStatus: deposit })
      }}
    >
      <h4 className="font-semibold">{title}</h4>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date et heure">
          <input type="datetime-local" className={inputCls} value={at} onChange={(e) => setAt(e.target.value)} required />
        </Field>
        <Field label="Kilométrage" hint={mileageMin != null ? `Départ : ${mileageMin.toLocaleString('fr-FR')} km` : undefined}>
          <input type="number" inputMode="numeric" min={mileageMin ?? 0} className={inputCls} value={mileage} onChange={(e) => setMileage(e.target.value)} placeholder="km" />
        </Field>
      </div>
      <Field label="Caution">
        <select className={inputCls} value={deposit} onChange={(e) => setDeposit(e.target.value)}>
          {DEPOSIT_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </Field>
      <div className="flex gap-2">
        <Btn type="submit" disabled={busy} className="flex-1">{busy ? 'Enregistrement…' : cta}</Btn>
        <Btn variant="ghost" onClick={onCancel} disabled={busy}>Annuler</Btn>
      </div>
    </form>
  )
}

function ExtendForm({ booking, pricePerDay, busy, onCancel, onSubmit }: {
  booking: FleetBooking
  pricePerDay: number
  busy: boolean
  onCancel: () => void
  onSubmit: (v: { endDate: string | null; extraPrice: string }) => void
}) {
  const initial = new Date(new Date(booking.endDate).getTime() + DAY)
  const [end, setEnd] = useState(toLocalInput(initial))
  const extraDays = Math.max(0, Math.ceil((new Date(end).getTime() - new Date(booking.endDate).getTime()) / DAY))
  const [extra, setExtra] = useState<string | null>(null)
  const extraValue = extra ?? String(Math.round(extraDays * pricePerDay * 100) / 100)
  return (
    <form
      className="mb-5 space-y-3 rounded-2xl bg-[#003CF0]/15 p-4 ring-1 ring-inset ring-[#3b6bff]/40"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit({ endDate: fromLocalInput(end), extraPrice: extraValue })
      }}
    >
      <h4 className="font-semibold">Prolonger la location</h4>
      <p className="text-xs text-white/60">Retour actuellement prévu {fmtDateTime(booking.endDate)}. La prolongation est refusée si le véhicule est déjà réservé ensuite.</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Nouveau retour">
          <input type="datetime-local" className={inputCls} value={end} min={toLocalInput(booking.endDate)} onChange={(e) => setEnd(e.target.value)} required />
        </Field>
        <Field label="Supplément (€)" hint={`${extraDays} j × ${money(pricePerDay)}`}>
          <input type="number" step="0.01" min={0} className={inputCls} value={extraValue} onChange={(e) => setExtra(e.target.value)} />
        </Field>
      </div>
      <div className="flex gap-2">
        <Btn type="submit" disabled={busy} className="flex-1">{busy ? 'Enregistrement…' : 'Prolonger'}</Btn>
        <Btn variant="ghost" onClick={onCancel} disabled={busy}>Annuler</Btn>
      </div>
    </form>
  )
}

function PaymentForm({ booking, busy, onCancel, onSubmit }: {
  booking: FleetBooking
  busy: boolean
  onCancel: () => void
  onSubmit: (v: { amountPaid: string; depositAmount: string; depositStatus: string }) => void
}) {
  const [paid, setPaid] = useState(String(booking.amountPaid))
  const [depAmount, setDepAmount] = useState(booking.depositAmount != null ? String(booking.depositAmount) : '')
  const [dep, setDep] = useState<string>(booking.depositStatus)
  return (
    <form
      className="mb-5 space-y-3 rounded-2xl bg-[#003CF0]/15 p-4 ring-1 ring-inset ring-[#3b6bff]/40"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit({ amountPaid: paid, depositAmount: depAmount, depositStatus: dep })
      }}
    >
      <h4 className="font-semibold">Paiement et caution</h4>
      <Field label={`Montant encaissé (total ${money(booking.totalPrice)})`}>
        <div className="flex gap-2">
          <input type="number" step="0.01" min={0} className={inputCls} value={paid} onChange={(e) => setPaid(e.target.value)} />
          <Btn variant="ghost" onClick={() => setPaid(String(booking.totalPrice))}>Soldé</Btn>
        </div>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Caution (€)">
          <input type="number" step="0.01" min={0} className={inputCls} value={depAmount} onChange={(e) => setDepAmount(e.target.value)} />
        </Field>
        <Field label="Statut caution">
          <select className={inputCls} value={dep} onChange={(e) => setDep(e.target.value)}>
            {DEPOSIT_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
      </div>
      <div className="flex gap-2">
        <Btn type="submit" disabled={busy} className="flex-1">{busy ? 'Enregistrement…' : 'Enregistrer'}</Btn>
        <Btn variant="ghost" onClick={onCancel} disabled={busy}>Annuler</Btn>
      </div>
    </form>
  )
}
