"use client"

import { useCallback, useEffect, useState } from "react"
import { ArrowDownRight, ArrowUpRight, CalendarClock, RefreshCw, Table2, LineChart as LineIcon, Wallet } from "lucide-react"
import type { AnalyticsRange, AnalyticsResult, Kpi } from "@/lib/analytics/compute"
import { BarChart, Gauge, LegendDot, LineChart, RankedBars, SegmentedBar, Sparkline, eur, num, pct } from "./charts"

const RANGE_OPTIONS: { id: AnalyticsRange; label: string }[] = [
  { id: "7d", label: "7 j" },
  { id: "30d", label: "30 j" },
  { id: "90d", label: "90 j" },
  { id: "12m", label: "12 mois" },
  { id: "ytd", label: "Année" },
]

const COMPARE_LABELS: Record<string, string> = {
  "7d": "vs 7 j précédents",
  "30d": "vs 30 j précédents",
  "90d": "vs 90 j précédents",
  "12m": "vs 12 mois précédents",
  ytd: "vs période précédente",
}
const compareLabel = (r: AnalyticsRange) => COMPARE_LABELS[r] ?? "vs mois précédent"

const MONTH_NAMES = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]

/** Les 24 derniers mois et les 3 prochains, du plus récent au plus ancien (valeur AAAA-MM). */
function monthOptions() {
  const now = new Date()
  const out: { id: AnalyticsRange; label: string }[] = []
  for (let i = 3; i >= -24; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1)
    const id = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` as AnalyticsRange
    out.push({ id, label: `${MONTH_NAMES[d.getMonth()][0].toUpperCase()}${MONTH_NAMES[d.getMonth()].slice(1)} ${d.getFullYear()}` })
  }
  return out
}
const isMonth = (r: string) => /^\d{4}-\d{2}$/.test(r)

const STATUS_COLORS: Record<string, string> = {
  CONFIRMED: "var(--viz-1)",
  ACTIVE: "var(--viz-3)",
  COMPLETED: "var(--viz-muted)",
  PENDING: "#f2a600",
  CANCELLED: "#ec4647",
}

export function StatisticsDashboard() {
  const [range, setRange] = useState<AnalyticsRange>("30d")
  const [data, setData] = useState<AnalyticsResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tableView, setTableView] = useState(false)

  const load = useCallback(async (r: AnalyticsRange) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/analytics?range=${r}&tz=${new Date().getTimezoneOffset()}`, { cache: "no-store" })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || "Impossible de charger les statistiques")
      setData(json as AnalyticsResult)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Impossible de charger les statistiques")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load(range)
  }, [range, load])

  const s = data?.series ?? []
  const labels = s.map((p) => p.label)
  const k = data?.kpis

  return (
    <div className="space-y-6">
      {/* Filtres : une seule rangée au-dessus des graphiques */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg bg-tint/[0.07] p-1 ring-1 ring-inset ring-line" role="group" aria-label="Période">
          {RANGE_OPTIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setRange(o.id)}
              aria-pressed={range === o.id}
              className={`rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
                range === o.id ? "bg-surface text-ink shadow-sm ring-1 ring-line" : "text-muted-ink hover:text-ink"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
        <select
          value={isMonth(range) ? range : ""}
          onChange={(e) => e.target.value && setRange(e.target.value as AnalyticsRange)}
          aria-label="Choisir un mois"
          className={`h-10 rounded-lg px-3 text-sm font-semibold ring-1 ring-inset transition-colors focus:outline-none focus:ring-2 focus:ring-accent-admin/40 ${
            isMonth(range) ? "bg-surface text-ink ring-accent-admin/50" : "bg-tint/[0.07] text-muted-ink ring-line"
          }`}
        >
          <option value="">Mois…</option>
          {monthOptions().map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-ink">
          {data && (
            <span>
              Du {new Date(data.start).toLocaleDateString("fr-FR")} au {new Date(new Date(data.end).getTime() - 1).toLocaleDateString("fr-FR")}
            </span>
          )}
          <button
            type="button"
            onClick={() => load(range)}
            disabled={loading}
            aria-label="Actualiser"
            className="rounded-lg p-2 ring-1 ring-inset ring-line transition-colors hover:bg-tint/10 hover:text-ink disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {error && <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">{error}</div>}

      {!data && loading && <Skeleton />}

      {data && k && (
        <div className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
          {/* Indicateurs clés */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
            <KpiTile label="Chiffre d'affaires" kpi={k.revenue} format={(n) => eur(n)} compare={compareLabel(range)} spark={s.map((p) => p.revenue)} />
            <KpiTile label="Taux d'occupation" kpi={k.occupancy} format={pct} compare={compareLabel(range)} spark={s.map((p) => p.occupancy)} delta="points" />
            <KpiTile label="Réservations" kpi={k.bookings} format={num} compare={compareLabel(range)} spark={s.map((p) => p.bookings)} />
            <KpiTile label="Panier moyen" kpi={k.averageBasket} format={(n) => eur(n)} compare={compareLabel(range)} />
            <KpiTile label="Prix moyen / jour loué" kpi={k.adr} format={(n) => eur(n)} compare={compareLabel(range)} />
            <KpiTile label="Durée moyenne" kpi={k.averageDuration} format={(n) => `${num(n)} j`} compare={compareLabel(range)} />
            <KpiTile label="Taux d'annulation" kpi={k.cancellationRate} format={pct} compare={compareLabel(range)} delta="points" lowerIsBetter />
          </div>

          {/* CA dans le temps + projection */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <Card
              className="xl:col-span-2"
              title="Chiffre d'affaires"
              subtitle="Réparti au prorata des jours loués"
              action={
                <button
                  type="button"
                  onClick={() => setTableView((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-ink ring-1 ring-inset ring-line hover:bg-tint/10 hover:text-ink"
                >
                  {tableView ? <LineIcon className="h-3.5 w-3.5" /> : <Table2 className="h-3.5 w-3.5" />}
                  {tableView ? "Graphique" : "Tableau"}
                </button>
              }
            >
              <div className="mb-3 flex flex-wrap gap-4">
                <LegendDot color="var(--viz-1)" label="Période" line />
                <LegendDot color="var(--viz-muted)" label="Période précédente" line />
              </div>
              {tableView ? (
                <SeriesTable data={data} />
              ) : (
                <LineChart
                  labels={labels}
                  format={(n) => eur(n, true)}
                  series={[
                    { key: "prev", label: "Période précédente", color: "var(--viz-muted)", values: s.map((p) => p.previousRevenue), muted: true },
                    { key: "cur", label: "Période", color: "var(--viz-1)", values: s.map((p) => p.revenue), area: true },
                  ]}
                />
              )}
            </Card>

            <Card title="30 prochains jours" subtitle="Ce qui est déjà réservé">
              <Gauge value={data.forward.occupancy} label="occupation prévue" />
              <dl className="mt-5 space-y-3 text-sm">
                <Line icon={<Wallet className="h-4 w-4" />} label="CA déjà réservé" value={eur(data.forward.revenue)} />
                <Line icon={<CalendarClock className="h-4 w-4" />} label="Départs prévus" value={num(data.forward.bookings)} />
              </dl>
            </Card>
          </div>

          {/* Réservations et occupation */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card title="Nouvelles réservations" subtitle="Par date de création">
              <div className="mb-3 flex flex-wrap gap-4">
                <LegendDot color="var(--viz-1)" label="Site" />
                <LegendDot color="var(--viz-2)" label="Saisie manuelle" />
              </div>
              <BarChart
                labels={labels}
                format={num}
                series={[
                  { key: "online", label: "Site", color: "var(--viz-1)", values: s.map((p) => p.online) },
                  { key: "manual", label: "Saisie manuelle", color: "var(--viz-2)", values: s.map((p) => p.manual) },
                ]}
              />
            </Card>
            <Card title="Taux d'occupation" subtitle="Jours loués / jours disponibles">
              <div className="mb-3 h-4" />
              <LineChart labels={labels} format={(n) => `${num(n)} %`} yMax={100} series={[{ key: "occ", label: "Occupation", color: "var(--viz-3)", values: s.map((p) => p.occupancy), area: true }]} />
            </Card>
          </div>

          {/* Véhicules */}
          <div className="grid grid-cols-1 gap-4">
            <Card title="Performance par véhicule" subtitle="Chiffre d'affaires et occupation sur la période">
              <RankedBars
                items={data.vehicles.slice(0, 10)}
                format={(n) => eur(n)}
                secondary={(id) => {
                  const v = data.vehicles.find((x) => x.id === id)
                  return v ? `${pct(v.occupancy)} · ${num(v.bookedDays)} j` : null
                }}
              />
              {data.vehicles.length > 10 && <p className="mt-3 text-xs text-muted-ink">+ {data.vehicles.length - 10} autres véhicules</p>}
            </Card>
          </div>

          {/* Répartitions */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card title="Statut des réservations" subtitle="Créées sur la période, hors terminées">
              <SegmentedBar items={data.status.map((x) => ({ ...x, color: STATUS_COLORS[x.id] }))} />
            </Card>
            <Card title="Clients" subtitle="Sur la période">
              <div className="grid grid-cols-2 gap-3">
                <Stat label="Clients uniques" value={num(data.customers.unique)} />
                <Stat label="Clients fidèles" value={num(data.customers.returning)} hint="Déjà venus avant la période" />
              </div>
              <div className="mt-5">
                <SegmentedBar
                  items={[
                    { id: "new", label: "Nouveaux clients", value: data.customers.unique - data.customers.returning, color: "var(--viz-1)" },
                    { id: "back", label: "Clients fidèles", value: data.customers.returning, color: "var(--viz-3)" },
                  ]}
                />
              </div>
            </Card>
          </div>

          {/* Comportements */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <Card title="Départs par jour" subtitle="Jour de la semaine du départ">
              <BarChart
                height={200}
                labels={data.weekdays.map((d) => d.label)}
                format={num}
                highlight={argMax(data.weekdays.map((d) => d.value))}
                series={[{ key: "dep", label: "Départs", color: "var(--viz-1)", values: data.weekdays.map((d) => d.value) }]}
              />
            </Card>
            <Card title="Délai de réservation" subtitle="Entre la réservation et le départ">
              <BarChart
                height={200}
                labels={data.leadTime.map((d) => d.label.replace("Moins de ", "<").replace("Plus de ", ">").replace(" à ", "–"))}
                format={num}
                series={[{ key: "lead", label: "Réservations", color: "var(--viz-3)", values: data.leadTime.map((d) => d.value) }]}
              />
            </Card>
            <Card title="Durée des locations" subtitle="Nombre de jours">
              <BarChart
                height={200}
                labels={data.durations.map((d) => d.label.replace(" à ", "–").replace(" et plus", "+"))}
                format={num}
                series={[{ key: "dur", label: "Réservations", color: "var(--viz-2)", values: data.durations.map((d) => d.value) }]}
              />
            </Card>
          </div>

          <Card title="Lieux de départ" subtitle="Les plus demandés">
            <RankedBars items={data.locations} format={num} empty="Aucun lieu de départ renseigné sur la période" />
          </Card>
        </div>
      )}
    </div>
  )
}

/* ---------- Pièces ---------- */

function argMax(xs: number[]) {
  let best = -1
  let idx: number | undefined
  xs.forEach((x, i) => {
    if (x > best) {
      best = x
      idx = i
    }
  })
  return best > 0 ? idx : undefined
}

function Card({
  title,
  subtitle,
  action,
  className = "",
  children,
}: {
  title: string
  subtitle?: string
  action?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <section className={`rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5 ${className}`}>
      <header className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-muted-ink">{subtitle}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  )
}

function KpiTile({
  label,
  kpi,
  format,
  compare,
  spark,
  delta = "percent",
  lowerIsBetter,
  hint,
}: {
  label: string
  kpi: Kpi
  format: (n: number) => string
  compare: string
  spark?: number[]
  delta?: "percent" | "points"
  lowerIsBetter?: boolean
  hint?: string
}) {
  const diff = kpi.value - kpi.previous
  const change = delta === "points" ? diff : kpi.previous ? (diff / kpi.previous) * 100 : null
  const up = diff > 0
  const flat = Math.abs(diff) < 1e-9
  const good = flat ? null : lowerIsBetter ? !up : up
  const text =
    change === null
      ? kpi.value > 0
        ? "nouveau"
        : "—"
      : `${up ? "+" : ""}${change.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}${delta === "points" ? " pt" : " %"}`

  return (
    <div className="flex flex-col rounded-2xl border border-line bg-surface p-4 shadow-sm" title={hint}>
      <p className="text-xs font-medium text-muted-ink">{label}</p>
      <p className="mt-1.5 truncate text-xl font-semibold tracking-tight text-ink tabular-nums sm:text-2xl">{format(kpi.value)}</p>
      <div className="mt-1 flex items-center gap-1.5 text-xs">
        <span
          className={`inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-md px-1.5 py-0.5 font-semibold ${
            good === null ? "bg-tint/10 text-muted-ink" : good ? "bg-emerald-500/12 text-emerald-300" : "bg-red-500/12 text-red-300"
          }`}
        >
          {!flat && (up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />)}
          {text}
        </span>
        <span className="hidden truncate text-muted-ink sm:inline">{compare}</span>
      </div>
      {spark && (
        <div className="mt-3">
          <Sparkline values={spark} />
        </div>
      )}
    </div>
  )
}

function Line({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint?: string }) {
  return (
    <div className="flex items-center justify-between gap-3" title={hint}>
      <dt className="flex items-center gap-2 text-muted-ink">
        {icon}
        {label}
      </dt>
      <dd className="font-semibold tabular-nums text-ink">{value}</dd>
    </div>
  )
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-line bg-app p-3" title={hint}>
      <p className="text-xs text-muted-ink">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums text-ink">{value}</p>
    </div>
  )
}

function SeriesTable({ data }: { data: AnalyticsResult }) {
  return (
    <div className="max-h-[260px] overflow-auto rounded-xl border border-line">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-solid-raised text-xs text-muted-ink">
          <tr>
            <th className="px-3 py-2 text-left font-medium">Période</th>
            <th className="px-3 py-2 text-right font-medium">CA</th>
            <th className="px-3 py-2 text-right font-medium">Précédent</th>
            <th className="px-3 py-2 text-right font-medium">Réservations</th>
            <th className="px-3 py-2 text-right font-medium">Occupation</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {data.series.map((p) => (
            <tr key={p.key} className="tabular-nums">
              <td className="px-3 py-2 text-ink">{p.label}</td>
              <td className="px-3 py-2 text-right font-semibold text-ink">{eur(p.revenue)}</td>
              <td className="px-3 py-2 text-right text-muted-ink">{eur(p.previousRevenue)}</td>
              <td className="px-3 py-2 text-right text-ink">{p.bookings}</td>
              <td className="px-3 py-2 text-right text-ink">{pct(p.occupancy)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Skeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-32 animate-pulse rounded-2xl border border-line bg-surface" />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-2xl border border-line bg-surface" />
    </div>
  )
}
