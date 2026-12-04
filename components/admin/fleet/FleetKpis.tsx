"use client"

import type { FleetTone } from '@/lib/fleet/status'
import type { FleetKpis as Kpis } from './types'
import { TONE_STYLES } from './utils'

interface Props {
  kpis: Kpis | undefined
  activeStatus: FleetTone | ''
  onStatus: (tone: FleetTone | '') => void
  onToday: () => void
}

/** Bandeau d'indicateurs : chaque carte filtre le planning sur le statut correspondant. */
export function FleetKpis({ kpis, activeStatus, onStatus, onToday }: Props) {
  const k = kpis
  const card = (tone: FleetTone | '', label: string, value: number | undefined, hint?: string) => {
    const active = activeStatus === tone && tone !== ''
    return (
      <button
        type="button"
        onClick={() => onStatus(active ? '' : tone)}
        className={`group relative flex flex-col justify-between rounded-2xl p-3.5 sm:p-4 text-left transition-all ring-1 ${
          active ? 'bg-white/15 ring-white/40' : 'bg-white/[0.06] ring-white/10 hover:bg-white/10'
        }`}
      >
        <span className="flex items-center gap-2 text-[11px] sm:text-xs font-medium uppercase tracking-wide text-white/60">
          {tone && <span className={`h-2 w-2 rounded-full ${TONE_STYLES[tone].dot}`} />}
          {label}
        </span>
        <span className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-semibold tabular-nums text-white">{value ?? '–'}</span>
          {hint && <span className="text-xs text-white/50">{hint}</span>}
        </span>
      </button>
    )
  }

  return (
    <div className="-mx-3 flex snap-x gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-3 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-8 [&>*]:min-w-[42%] [&>*]:snap-start sm:[&>*]:min-w-0">
      {card('', 'Parc total', k?.total, 'véhicules')}
      {card('available', 'Disponibles', k?.available)}
      {card('rented', 'En location', k?.rented)}
      {card('upcoming', 'Réservés bientôt', k?.upcoming, '7 j')}
      {card('blocked', 'Immobilisés', k?.blocked)}
      <button
        type="button"
        onClick={onToday}
        className="flex flex-col justify-between rounded-2xl bg-[#003CF0]/30 p-3.5 sm:p-4 text-left ring-1 ring-[#3b6bff]/40 transition-colors hover:bg-[#003CF0]/45"
      >
        <span className="text-[11px] sm:text-xs font-medium uppercase tracking-wide text-white/70">Départs du jour</span>
        <span className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-semibold tabular-nums text-white">{k?.departuresToday ?? '–'}</span>
          {k && <span className="text-xs text-white/60">{k.departuresDone} faits</span>}
        </span>
      </button>
      <button
        type="button"
        onClick={onToday}
        className="flex flex-col justify-between rounded-2xl bg-[#003CF0]/30 p-3.5 sm:p-4 text-left ring-1 ring-[#3b6bff]/40 transition-colors hover:bg-[#003CF0]/45"
      >
        <span className="text-[11px] sm:text-xs font-medium uppercase tracking-wide text-white/70">Retours du jour</span>
        <span className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-semibold tabular-nums text-white">{k?.returnsToday ?? '–'}</span>
          {k && <span className="text-xs text-white/60">{k.returnsDone} faits</span>}
        </span>
      </button>
      <button
        type="button"
        onClick={() => onStatus(activeStatus === 'late' ? '' : 'late')}
        className={`flex flex-col justify-between rounded-2xl p-3.5 sm:p-4 text-left ring-1 transition-colors ${
          k && k.late > 0
            ? 'bg-red-500/20 ring-red-400/50 hover:bg-red-500/30'
            : 'bg-white/[0.06] ring-white/10 hover:bg-white/10'
        } ${activeStatus === 'late' ? 'ring-2 ring-red-300' : ''}`}
      >
        <span className="flex items-center gap-2 text-[11px] sm:text-xs font-medium uppercase tracking-wide text-white/70">
          <span className={`h-2 w-2 rounded-full ${TONE_STYLES.late.dot}`} />
          En retard
        </span>
        <span className="mt-2 text-2xl sm:text-3xl font-semibold tabular-nums text-white">{k?.late ?? '–'}</span>
      </button>
    </div>
  )
}
