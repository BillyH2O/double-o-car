"use client"

import { useCallback, useEffect, useState } from "react"
import { CalendarRange, Plus, Trash2 } from "lucide-react"
import { Field, fieldCls } from "./styles"

interface PriceRule {
  id: string
  startDate: string
  endDate: string
  pricePerDay: number
  label: string | null
}

const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" })

/**
 * Prix par jour différent sur une période choisie (saison, vacances, promo).
 * Les réservations du site et du planning facturent chaque jour au prix de sa période.
 * Section placée dans le formulaire véhicule : rien n'est soumis avec le formulaire, chaque
 * période est enregistrée tout de suite.
 */
export function PriceRulesField({ vehicleId, basePrice }: { vehicleId: string; basePrice: string }) {
  const [rules, setRules] = useState<PriceRule[]>([])
  const [form, setForm] = useState({ startDate: "", endDate: "", pricePerDay: "", label: "", allVehicles: false })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/vehicles/${vehicleId}/prices`)
    if (res.ok) setRules(await res.json())
  }, [vehicleId])

  useEffect(() => {
    load()
  }, [load])

  const add = async () => {
    setError(null)
    setBusy(true)
    try {
      const res = await fetch(`/api/admin/vehicles/${vehicleId}/prices`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Erreur")
      setRules(data)
      setForm({ startDate: "", endDate: "", pricePerDay: "", label: "", allVehicles: false })
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur")
    } finally {
      setBusy(false)
    }
  }

  const remove = async (id: string) => {
    if (!confirm("Supprimer ce prix de période ?")) return
    await fetch(`/api/admin/vehicles/${vehicleId}/prices/${id}`, { method: "DELETE" })
    load()
  }

  const today = new Date().toISOString().slice(0, 10)
  const noSubmit = (e: React.KeyboardEvent) => e.key === "Enter" && (e.preventDefault(), add())

  return (
    <div className="space-y-3">
      {rules.length > 0 ? (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
          {rules.map((r) => {
            const past = r.endDate < today
            return (
              <li key={r.id} className={`flex items-center gap-3 px-3 py-2 text-sm ${past ? "opacity-50" : ""}`}>
                <CalendarRange className="h-4 w-4 shrink-0 text-muted-ink" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-ink">
                    {fmt(r.startDate)} → {fmt(r.endDate)}
                  </span>
                  {r.label && <span className="block truncate text-xs text-muted-ink">{r.label}</span>}
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-ink">{r.pricePerDay} €/j</span>
                <button
                  type="button"
                  onClick={() => remove(r.id)}
                  className="rounded-lg p-1.5 text-muted-ink transition hover:bg-red-500/10 hover:text-red-500"
                  aria-label="Supprimer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-line px-3 py-2.5 text-xs text-muted-ink">
          Aucune période : le prix de base{basePrice ? ` (${basePrice} €/j)` : ""} s&apos;applique toute l&apos;année.
        </p>
      )}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_110px]">
        <Field label="Du">
          <input type="date" value={form.startDate} onKeyDown={noSubmit} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value, endDate: f.endDate && f.endDate < e.target.value ? e.target.value : f.endDate }))} className={fieldCls} />
        </Field>
        <Field label="Au (inclus)">
          <input type="date" value={form.endDate} min={form.startDate || undefined} onKeyDown={noSubmit} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} className={fieldCls} />
        </Field>
        <Field label="Prix / jour (€)" className="col-span-2 sm:col-span-1">
          <input type="number" step="0.01" min={0} inputMode="decimal" value={form.pricePerDay} onKeyDown={noSubmit} onChange={(e) => setForm((f) => ({ ...f, pricePerDay: e.target.value }))} className={fieldCls} placeholder={basePrice || "0"} />
        </Field>
        <Field label="Libellé (optionnel)" className="col-span-2 sm:col-span-3">
          <input type="text" value={form.label} onKeyDown={noSubmit} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} className={fieldCls} placeholder="Ex. Vacances de Noël" />
        </Field>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-xs text-muted-ink">
          <input type="checkbox" checked={form.allVehicles} onChange={(e) => setForm((f) => ({ ...f, allVehicles: e.target.checked }))} className="h-4 w-4 accent-[#003CF0]" />
          Appliquer à tous les véhicules
        </label>
        <button
          type="button"
          onClick={add}
          disabled={busy || !form.startDate || !form.endDate || !form.pricePerDay}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent-admin px-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
          Ajouter la période
        </button>
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  )
}
