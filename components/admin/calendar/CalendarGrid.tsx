"use client";

import { getDaysInMonth } from "@/lib/utils/calendarUtils"
import { getDayStatus } from "@/lib/utils/calendarStatusUtils"
import { Booking, Availability } from "@/lib/services/vehicleAvailabilityService"
import { getDayNamesStatic } from "@/lib/utils/calendarTranslations"

interface CalendarGridProps {
  currentMonth: Date
  bookings: Booking[]
  availability: Availability[]
  compact?: boolean
  locale?: 'fr' | 'en' | 'nl'
}

export function CalendarGrid({ currentMonth, bookings, availability, compact, locale = 'fr' }: CalendarGridProps) {
  const days = getDaysInMonth(currentMonth)
  const dayNames = getDayNamesStatic(locale)

  return (
    <div className={compact 
      ? "rounded-lg border border-line bg-surface p-2"
      : "rounded-2xl border border-line bg-surface p-4 shadow-sm"
    }>
      <div className={compact 
        ? "grid grid-cols-7 gap-1 mb-1"
        : "grid grid-cols-7 gap-2 mb-2"
      }>
        {dayNames.map((day) => (
          <div key={day} className={compact
            ? "text-center text-ink/80 font-montserrat font-semibold text-xs py-1"
            : "text-center text-ink/80 font-montserrat font-semibold text-sm py-2"
          }>
            {day}
          </div>
        ))}
      </div>
      <div className={compact ? "grid grid-cols-7 gap-1" : "grid grid-cols-7 gap-2"}>
        {days.map((date, index) => {
          const status = getDayStatus(date, bookings, availability)
          return (
            <div
              key={index}
              className={`
                aspect-square flex items-center justify-center ${compact ? "rounded" : "rounded-lg"} font-montserrat ${compact ? "text-xs" : "text-sm"}
                ${status === 'booked' || status === 'unavailable'
                  ? compact ? 'bg-red-500/15 text-red-300/70 line-through ring-1 ring-inset ring-red-400/25' : 'bg-red-500 text-white'
                  : status === 'available'
                  ? compact ? 'bg-emerald-400/15 text-emerald-100 ring-1 ring-inset ring-emerald-300/30' : 'bg-green-500 text-white'
                  : 'bg-tint/5 text-ink/30'
                }
              `}
            >
              {date ? date.getDate() : ''}
            </div>
          )
        })}
      </div>
    </div>
  )
}

