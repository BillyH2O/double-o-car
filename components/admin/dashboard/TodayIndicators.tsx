"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { CarFront, CheckCircle2, LogIn, LogOut } from "lucide-react"
import type { FleetData } from "@/components/admin/fleet/types"
import { addDays, api, startOfDay } from "@/components/admin/fleet/utils"

/** Indicateurs du jour sous le lien du planning : arrivées, départs, véhicules réservés / disponibles. */
export function TodayIndicators() {
  const [kpis, setKpis] = useState<FleetData["kpis"] | null>(null)

  useEffect(() => {
    const load = () => {
      const dayStart = startOfDay(new Date())
      const dayEnd = addDays(dayStart, 1)
      const qs = new URLSearchParams({
        from: dayStart.toISOString(),
        to: dayEnd.toISOString(),
        dayStart: dayStart.toISOString(),
        dayEnd: dayEnd.toISOString(),
      })
      api<FleetData>(`/api/admin/fleet?${qs}`)
        .then((d) => setKpis(d.kpis))
        .catch(() => {})
    }
    load()
    const timer = window.setInterval(() => document.visibilityState === "visible" && load(), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const k = kpis
  const reserved = k ? k.rented + k.upcoming : undefined

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Tile icon={<LogIn className="h-4 w-4" />} label="Arrivées aujourd'hui" value={k?.returnsToday} hint={k ? `${k.returnsDone} rendue${k.returnsDone > 1 ? "s" : ""}` : undefined} />
      <Tile icon={<LogOut className="h-4 w-4" />} label="Départs aujourd'hui" value={k?.departuresToday} hint={k ? `${k.departuresDone} parti${k.departuresDone > 1 ? "s" : ""}` : undefined} />
      <Tile icon={<CarFront className="h-4 w-4" />} label="Véhicules réservés" value={reserved} total={k?.total} hint={k ? `${k.rented} en location · ${k.upcoming} sous 7 j` : undefined} />
      <Tile icon={<CheckCircle2 className="h-4 w-4" />} label="Véhicules disponibles" value={k?.available} total={k?.total} hint={k && k.blocked ? `${k.blocked} immobilisé${k.blocked > 1 ? "s" : ""}` : undefined} />
    </div>
  )
}

function Tile({ icon, label, value, total, hint }: { icon: React.ReactNode; label: string; value?: number; total?: number; hint?: string }) {
  return (
    <Link
      href="/admin/planning"
      className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-4 shadow-sm transition-colors hover:border-accent-admin/40 hover:bg-raised"
    >
      <span className="flex items-center gap-2 text-xs font-medium text-muted-ink">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-admin/12 text-accent-admin">{icon}</span>
        {label}
      </span>
      <span className="mt-3 flex items-baseline gap-1">
        <span className="text-3xl font-semibold tabular-nums text-ink">{value ?? "–"}</span>
        {total !== undefined && <span className="text-base font-medium tabular-nums text-muted-ink">/ {total}</span>}
      </span>
      {hint && <span className="mt-1 truncate text-xs text-muted-ink">{hint}</span>}
    </Link>
  )
}
