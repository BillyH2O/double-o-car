"use client";

import { getNamespaceTranslations } from "@/lib/utils/messageLoader"

interface CalendarLegendProps {
  compact?: boolean
  locale?: 'fr' | 'en' | 'nl'
}

export function CalendarLegend({ compact, locale = 'fr' }: CalendarLegendProps) {
  const translations = getNamespaceTranslations(locale, 'calendarLegend') as Record<string, unknown>
  const available = String(translations.available || 'Disponible')
  const reserved = String(translations.reserved || 'Réservé')
  const reservedUnavailable = String(translations.reservedUnavailable || 'Réservé / Indisponible')
  
  return (
    <div className={compact 
      ? "flex gap-3 text-xs font-montserrat"
      : "flex gap-4 text-sm font-montserrat"
    }>
      <div className="flex items-center gap-1.5">
        <div className={compact ? "w-3 h-3 rounded bg-red-500/15 ring-1 ring-inset ring-red-400/40" : "w-4 h-4 bg-red-500 rounded"}></div>
        <span className={compact ? "text-ink/80" : "text-ink"}>
          {compact ? reserved : reservedUnavailable}
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <div className={compact ? "w-3 h-3 rounded bg-emerald-400/15 ring-1 ring-inset ring-emerald-300/50" : "w-4 h-4 bg-green-500 rounded"}></div>
        <span className={compact ? "text-ink/80" : "text-ink"}>{available}</span>
      </div>
    </div>
  )
}

