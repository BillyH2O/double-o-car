"use client"

/**
 * Graphiques SVG du panel admin, sans dépendance.
 * Couleurs : variables --viz-* (palette validée clair / sombre), textes en encres du thème.
 * Marques fines, grille en filets, survol avec info-bulle sur chaque graphique.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react"

/* ---------- Outils ---------- */

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

/** Graduations « rondes » de 0 à max. */
function niceTicks(max: number, count = 4): number[] {
  if (!(max > 0)) return [0, 1]
  const raw = max / count
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw
  const top = Math.ceil(max / step) * step
  const ticks: number[] = []
  for (let v = 0; v <= top + step / 2; v += step) ticks.push(Math.round(v * 1e6) / 1e6)
  return ticks
}

export const eur = (n: number, compact = false) =>
  n.toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: compact || Math.abs(n) >= 1000 ? 0 : 2,
    ...(compact && Math.abs(n) >= 10_000 ? { notation: "compact" } : {}),
  })
export const pct = (n: number) => `${n.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`
export const num = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 1 })

function Tooltip({ x, y, width, children }: { x: number; y: number; width: number; children: React.ReactNode }) {
  const left = Math.min(Math.max(x, 90), Math.max(90, width - 90))
  return (
    <div
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-line bg-solid px-3 py-2 text-xs shadow-xl"
      style={{ left, top: y - 10 }}
    >
      {children}
    </div>
  )
}

export function LegendDot({ color, label, line }: { color: string; label: string; line?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-ink">
      {line ? (
        <span className="h-0.5 w-3.5 rounded-full" style={{ background: color }} />
      ) : (
        <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: color }} />
      )}
      {label}
    </span>
  )
}

/** Une étiquette sur `every`, la dernière toujours, sans chevauchement avec l'avant-dernière affichée. */
function showLabel(i: number, n: number, every: number) {
  if (i === n - 1) return true
  return i % every === 0 && n - 1 - i >= every
}

/* ---------- Courbe / aire ---------- */

export interface LineSeries {
  key: string
  label: string
  color: string
  values: number[]
  area?: boolean
  /** Série de comparaison : trait fin et discret. */
  muted?: boolean
}

export function LineChart({
  labels,
  series,
  format,
  height = 260,
  yMax,
}: {
  labels: string[]
  series: LineSeries[]
  format: (n: number) => string
  height?: number
  yMax?: number
}) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const gid = useId().replace(/:/g, "")
  const pad = { top: 12, right: 12, bottom: 28, left: 56 }
  const w = Math.max(0, width - pad.left - pad.right)
  const h = height - pad.top - pad.bottom
  const n = labels.length
  const max = yMax ?? Math.max(0, ...series.flatMap((s) => s.values))
  const ticks = niceTicks(max)
  const top = ticks[ticks.length - 1] || 1
  const x = (i: number) => (n <= 1 ? w / 2 : (i / (n - 1)) * w)
  const y = (v: number) => h - (v / top) * h

  const path = (vals: number[]) => vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("")
  const labelEvery = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(w / 64))))

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const i = n <= 1 ? 0 : Math.round(((e.clientX - r.left) / r.width) * (n - 1))
    setHover(Math.max(0, Math.min(n - 1, i)))
  }

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} className="block overflow-visible" role="img">
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={`${gid}-${s.key}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.28} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <g transform={`translate(${pad.left},${pad.top})`}>
            {ticks.map((t) => (
              <g key={t} transform={`translate(0,${y(t)})`}>
                <line x1={0} x2={w} className="stroke-tint/10" strokeWidth={1} />
                <text x={-10} dy="0.32em" textAnchor="end" className="fill-muted-ink text-[11px] tabular-nums">
                  {format(t)}
                </text>
              </g>
            ))}
            {labels.map((l, i) =>
              showLabel(i, n, labelEvery) ? (
                <text key={i} x={x(i)} y={h + 18} textAnchor={i === 0 && n > 1 ? "start" : i === n - 1 && n > 1 ? "end" : "middle"} className="fill-muted-ink text-[11px]">
                  {l}
                </text>
              ) : null
            )}
            {series.map((s) =>
              s.area ? <path key={`a-${s.key}`} d={`${path(s.values)}L${x(n - 1)},${h}L${x(0)},${h}Z`} fill={`url(#${gid}-${s.key})`} /> : null
            )}
            {series.map((s) => (
              <path
                key={s.key}
                d={path(s.values)}
                fill="none"
                stroke={s.color}
                strokeWidth={s.muted ? 1.5 : 2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}
            {hover !== null && (
              <g>
                <line x1={x(hover)} x2={x(hover)} y1={0} y2={h} className="stroke-tint/30" strokeWidth={1} />
                {series.map((s) => (
                  <circle key={s.key} cx={x(hover)} cy={y(s.values[hover] ?? 0)} r={4.5} fill={s.color} className="stroke-solid" strokeWidth={2} />
                ))}
              </g>
            )}
            <rect width={w} height={h} fill="transparent" onPointerMove={onMove} onPointerLeave={() => setHover(null)} />
          </g>
        </svg>
      )}
      {hover !== null && width > 0 && (
        <Tooltip x={pad.left + x(hover)} y={pad.top + Math.min(...series.map((s) => y(s.values[hover] ?? 0)))} width={width}>
          <div className="mb-1 font-semibold text-ink">{labels[hover]}</div>
          {series.map((s) => (
            <div key={s.key} className="flex items-center justify-between gap-4">
              <LegendDot color={s.color} label={s.label} line />
              <span className="font-semibold tabular-nums text-ink">{format(s.values[hover] ?? 0)}</span>
            </div>
          ))}
        </Tooltip>
      )}
    </div>
  )
}

/* ---------- Barres verticales (simples ou empilées) ---------- */

export interface BarSeries {
  key: string
  label: string
  color: string
  values: number[]
}

export function BarChart({
  labels,
  series,
  format,
  height = 240,
  highlight,
}: {
  labels: string[]
  series: BarSeries[]
  format: (n: number) => string
  height?: number
  /** Index mis en avant (les autres en couleur atténuée) — série unique seulement. */
  highlight?: number
}) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const pad = { top: 12, right: 8, bottom: 28, left: 40 }
  const w = Math.max(0, width - pad.left - pad.right)
  const h = height - pad.top - pad.bottom
  const n = labels.length
  const totals = labels.map((_, i) => series.reduce((s, se) => s + (se.values[i] ?? 0), 0))
  const ticks = niceTicks(Math.max(0, ...totals))
  const top = ticks[ticks.length - 1] || 1
  const slot = n ? w / n : 0
  const bw = Math.max(2, Math.min(36, slot * 0.62))
  const y = (v: number) => h - (v / top) * h
  const labelEvery = slot > 0 ? Math.max(1, Math.ceil(40 / slot)) : 1

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} className="block" role="img">
          <g transform={`translate(${pad.left},${pad.top})`}>
            {ticks.map((t) => (
              <g key={t} transform={`translate(0,${y(t)})`}>
                <line x1={0} x2={w} className="stroke-tint/10" strokeWidth={1} />
                <text x={-8} dy="0.32em" textAnchor="end" className="fill-muted-ink text-[11px] tabular-nums">
                  {format(t)}
                </text>
              </g>
            ))}
            {labels.map((l, i) => {
              const cx = slot * i + slot / 2
              let acc = 0
              return (
                <g key={i}>
                  {series.map((s, si) => {
                    const v = s.values[i] ?? 0
                    if (v <= 0) return null
                    const y0 = y(acc)
                    acc += v
                    const y1 = y(acc)
                    const isTop = series.slice(si + 1).every((o) => (o.values[i] ?? 0) <= 0)
                    const hgt = Math.max(1, y0 - y1 - (si > 0 ? 2 : 0)) // 2 px d'écart entre segments
                    const r = isTop ? Math.min(4, bw / 2, hgt) : 0
                    const dim = highlight !== undefined && highlight !== i
                    return (
                      <path
                        key={s.key}
                        d={roundedTop(cx - bw / 2, y1, bw, hgt, r)}
                        fill={dim ? "var(--viz-muted)" : s.color}
                        opacity={hover !== null && hover !== i ? 0.55 : 1}
                      />
                    )
                  })}
                  {showLabel(i, n, labelEvery) && (
                    <text x={cx} y={h + 18} textAnchor="middle" className="fill-muted-ink text-[11px]">
                      {l}
                    </text>
                  )}
                  <rect
                    x={slot * i}
                    width={slot}
                    height={h}
                    fill="transparent"
                    onPointerEnter={() => setHover(i)}
                    onPointerLeave={() => setHover(null)}
                  />
                </g>
              )
            })}
          </g>
        </svg>
      )}
      {hover !== null && width > 0 && (
        <Tooltip x={pad.left + slot * hover + slot / 2} y={pad.top + y(totals[hover])} width={width}>
          <div className="mb-1 font-semibold text-ink">{labels[hover]}</div>
          {series.map((s) => (
            <div key={s.key} className="flex items-center justify-between gap-4">
              <LegendDot color={s.color} label={s.label} />
              <span className="font-semibold tabular-nums text-ink">{format(s.values[hover] ?? 0)}</span>
            </div>
          ))}
          {series.length > 1 && (
            <div className="mt-1 flex justify-between gap-4 border-t border-line pt-1 text-muted-ink">
              Total <span className="font-semibold tabular-nums text-ink">{format(totals[hover])}</span>
            </div>
          )}
        </Tooltip>
      )}
    </div>
  )
}

/** Rectangle à coins supérieurs arrondis, ancré sur la ligne de base. */
function roundedTop(x: number, y: number, w: number, h: number, r: number) {
  if (r <= 0) return `M${x},${y}h${w}v${h}h${-w}Z`
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
}

/* ---------- Barres horizontales classées ---------- */

export function RankedBars({
  items,
  format,
  color = "var(--viz-1)",
  secondary,
  empty = "Aucune donnée sur la période",
  max: maxOverride,
}: {
  items: { id: string; label: string; sublabel?: string | null; value: number }[]
  format: (n: number) => string
  color?: string
  secondary?: (id: string) => React.ReactNode
  empty?: string
  max?: number
}) {
  const max = maxOverride ?? Math.max(0, ...items.map((i) => i.value))
  if (!items.length || max <= 0) return <p className="py-6 text-center text-sm text-muted-ink">{empty}</p>
  return (
    <ul className="space-y-3">
      {items.map((it) => (
        <li key={it.id} className="group">
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-ink">
              {it.label}
              {it.sublabel && <span className="ml-1.5 font-mono text-[11px] text-muted-ink">{it.sublabel}</span>}
            </span>
            <span className="shrink-0 tabular-nums text-ink">
              <span className="font-semibold">{format(it.value)}</span>
              {secondary && <span className="ml-2 text-xs text-muted-ink">{secondary(it.id)}</span>}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-tint/10">
            <div
              className="h-full rounded-full transition-[width] duration-500"
              style={{ width: `${Math.max(1.5, (it.value / max) * 100)}%`, background: color }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

/* ---------- Barre segmentée (part du tout) ---------- */

export function SegmentedBar({
  items,
  format = num,
}: {
  items: { id: string; label: string; value: number; color: string }[]
  format?: (n: number) => string
}) {
  const total = items.reduce((s, i) => s + i.value, 0)
  const [hover, setHover] = useState<string | null>(null)
  if (total <= 0) return <p className="py-6 text-center text-sm text-muted-ink">Aucune donnée sur la période</p>
  return (
    <div>
      <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-full">
        {items
          .filter((i) => i.value > 0)
          .map((i) => (
            <div
              key={i.id}
              title={`${i.label} : ${format(i.value)}`}
              onPointerEnter={() => setHover(i.id)}
              onPointerLeave={() => setHover(null)}
              className="h-full transition-opacity first:rounded-l-full last:rounded-r-full"
              style={{ width: `${(i.value / total) * 100}%`, background: i.color, opacity: hover && hover !== i.id ? 0.45 : 1 }}
            />
          ))}
      </div>
      <ul className="mt-4 space-y-2">
        {items.map((i) => (
          <li
            key={i.id}
            className={`flex items-center justify-between gap-3 text-sm transition-opacity ${hover && hover !== i.id ? "opacity-50" : ""}`}
            onPointerEnter={() => setHover(i.id)}
            onPointerLeave={() => setHover(null)}
          >
            <span className="flex min-w-0 items-center gap-2 text-ink">
              <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: i.color }} />
              <span className="truncate">{i.label}</span>
            </span>
            <span className="shrink-0 tabular-nums">
              <span className="font-semibold text-ink">{format(i.value)}</span>
              <span className="ml-2 w-10 text-xs text-muted-ink">{Math.round((i.value / total) * 100)} %</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ---------- Jauge circulaire (une valeur sur 100) ---------- */

export function Gauge({ value, label, color = "var(--viz-1)" }: { value: number; label: string; color?: string }) {
  const r = 52
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(100, value))
  return (
    <div className="relative mx-auto h-36 w-36">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx={60} cy={60} r={r} fill="none" className="stroke-tint/10" strokeWidth={10} />
        <circle
          cx={60}
          cy={60}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={`${(v / 100) * c} ${c}`}
          className="transition-[stroke-dasharray] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-semibold tabular-nums text-ink">{pct(value)}</span>
        <span className="text-[11px] text-muted-ink">{label}</span>
      </div>
    </div>
  )
}

/* ---------- Mini-courbe pour les tuiles ---------- */

export function Sparkline({ values, color = "var(--viz-1)" }: { values: number[]; color?: string }) {
  const gid = useId().replace(/:/g, "")
  const d = useMemo(() => {
    const n = values.length
    if (n < 2) return null
    const max = Math.max(...values)
    const min = Math.min(...values)
    const span = max - min || 1
    const pts = values.map((v, i) => [(i / (n - 1)) * 100, 28 - ((v - min) / span) * 24])
    const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("")
    return { line, area: `${line}L100,32L0,32Z` }
  }, [values])
  if (!d) return <div className="h-8" />
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="h-8 w-full" aria-hidden>
      <defs>
        <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.25} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={d.area} fill={`url(#${gid})`} />
      <path d={d.line} fill="none" stroke={color} strokeWidth={1.75} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  )
}
