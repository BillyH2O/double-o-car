"use client"

import { useState, useRef, useEffect } from "react"
import { useGlobalStats } from "@/hooks/useGlobalStats"
import { StatsPeriod } from "@/hooks/useVehicleStats"
import Loader from "@/components/ui/Loader"

export function GlobalStats() {
  const [statsPeriod, setStatsPeriod] = useState<StatsPeriod>('currentmonth')
  const { stats, loading: statsLoading, refetch: refetchStats } = useGlobalStats(statsPeriod)
  const statsRefetchRef = useRef<(() => Promise<void>) | null>(null)

  // Exposer refetch pour les autres composants (dans useEffect pour éviter l'accès aux refs pendant le render)
  useEffect(() => {
    statsRefetchRef.current = refetchStats
  }, [refetchStats])

  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0 mb-4">
        <h3 className="text-base font-semibold text-ink">
          Statistiques globales
        </h3>
        <select
          value={statsPeriod}
          onChange={(e) => setStatsPeriod(e.target.value as StatsPeriod)}
          className="w-full min-w-0 rounded-lg border border-line bg-app px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent-admin/40 sm:w-auto"
        >
          <optgroup label="Passé" className="bg-solid text-ink">
            <option value="lastmonth" className="bg-solid text-ink">Mois précédent</option>
            <option value="3months" className="bg-solid text-ink">3 derniers mois</option>
            <option value="6months" className="bg-solid text-ink">6 derniers mois</option>
            <option value="1year" className="bg-solid text-ink">1 dernière année</option>
          </optgroup>
          <optgroup label="Présent" className="bg-solid text-ink">
            <option value="currentmonth" className="bg-solid text-ink">Mois en cours</option>
          </optgroup>
          <optgroup label="Futur" className="bg-solid text-ink">
            <option value="nextmonth" className="bg-solid text-ink">Mois prochain</option>
            <option value="next3months" className="bg-solid text-ink">3 prochains mois</option>
            <option value="next6months" className="bg-solid text-ink">6 prochains mois</option>
            <option value="next1year" className="bg-solid text-ink">1 prochaine année</option>
          </optgroup>
        </select>
      </div>

      {statsLoading && (
        <div className="text-center py-4">
          <Loader />
        </div>
      )}

      {stats && !statsLoading && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-line bg-app p-4">
              <div className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-ink">Véhicules</div>
              <div className="text-2xl font-semibold tracking-tight text-ink">
                {stats.totalVehicles}
              </div>
            </div>

            <div className="rounded-xl border border-line bg-app p-4">
              <div className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-ink">Jours réservés</div>
              <div className="text-2xl font-semibold tracking-tight text-ink">
                {stats.bookedDays}
                <span className="text-sm font-normal text-ink/70 ml-1">
                  / {stats.totalVehicleDays}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-line bg-app p-4">
              <div className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-ink">Taux de remplissage</div>
              <div className="text-2xl font-semibold tracking-tight text-ink">
                {stats.fillRate}%
              </div>
              <div className="mt-3 h-1.5 w-full rounded-full bg-tint/15">
                <div
                  className="h-1.5 rounded-full bg-accent-admin transition-all duration-300"
                  style={{ width: `${Math.min(stats.fillRate, 100)}%` }}
                ></div>
              </div>
            </div>

            <div className="rounded-xl border border-line bg-app p-4">
              <div className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-ink">Chiffre d&apos;affaires</div>
              <div className="text-2xl font-semibold tracking-tight text-ink">
                {stats.revenue.toFixed(2)}€
              </div>
            </div>
          </div>

          <div className="mt-4 text-xs text-muted-ink">
            Période : {new Date(stats.startDate).toLocaleDateString('fr-FR')} - {new Date(stats.endDate).toLocaleDateString('fr-FR')}
          </div>
        </>
      )}
    </div>
  )
}

