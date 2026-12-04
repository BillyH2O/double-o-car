import { useState, useEffect } from "react"
import { useVehicleStats, type StatsPeriod } from "@/hooks/useVehicleStats"
import Loader from "@/components/ui/Loader"

interface CalendarStatsProps {
  vehicleId: string
  refetchRef?: React.MutableRefObject<(() => Promise<void>) | null>
}

export function CalendarStats({ vehicleId, refetchRef }: CalendarStatsProps) {
  const [statsPeriod, setStatsPeriod] = useState<StatsPeriod>('currentmonth')
  const { stats, loading: statsLoading, refetch: refetchStats } = useVehicleStats({
    vehicleId,
    period: statsPeriod,
  })

  useEffect(() => {
    if (refetchRef) {
      refetchRef.current = refetchStats
    }
  }, [refetchStats, refetchRef])

  return (
    <div className="rounded-2xl border border-line bg-surface shadow-sm p-4 sm:p-6 border border-tint/10">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0 mb-4">
        <h3 className="text-ink text-base sm:text-lg font-montserrat font-semibold">
          Statistiques
        </h3>
        <select
          value={statsPeriod}
          onChange={(e) => setStatsPeriod(e.target.value as StatsPeriod)}
          className="bg-tint/20 text-ink border border-tint/30 rounded-lg px-3 sm:px-4 py-2 font-montserrat text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 [&>option]:bg-solid [&>option]:text-ink w-full sm:w-auto min-w-0"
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
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-tint/10 rounded-lg p-4">
              <div className="text-ink/70 text-sm font-montserrat mb-1">Jours réservés</div>
              <div className="text-ink text-2xl font-montserrat font-bold">
                {stats.bookedDays}
                <span className="text-sm font-normal text-ink/70 ml-1">
                  / {stats.totalDays}
                </span>
              </div>
            </div>
            <div className="bg-tint/10 rounded-lg p-4">
              <div className="text-ink/70 text-sm font-montserrat mb-1">Jours disponibles</div>
              <div className="text-ink text-2xl font-montserrat font-bold">
                {stats.availableDays}
              </div>
            </div>
            <div className="bg-tint/10 rounded-lg p-4">
              <div className="text-ink/70 text-sm font-montserrat mb-1">Taux de remplissage</div>
              <div className="text-ink text-2xl font-montserrat font-bold">
                {stats.fillRate}%
              </div>
              <div className="mt-2 w-full bg-tint/20 rounded-full h-2">
                <div
                  className="bg-green-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(stats.fillRate, 100)}%` }}
                ></div>
              </div>
            </div>
            <div className="bg-tint/10 rounded-lg p-4">
              <div className="text-ink/70 text-sm font-montserrat mb-1">Chiffre d&apos;affaires</div>
              <div className="text-ink text-2xl font-montserrat font-bold">
                {stats.revenue.toFixed(2)}€
              </div>
            </div>
          </div>

          <div className="mt-4 text-xs text-ink/60 font-montserrat">
            Période : {new Date(stats.startDate).toLocaleDateString('fr-FR')} - {new Date(stats.endDate).toLocaleDateString('fr-FR')}
          </div>
        </>
      )}
    </div>
  )
}

