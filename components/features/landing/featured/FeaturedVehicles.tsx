"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useVehicles } from "@/hooks/useVehicles"
import { useVehiclesMapping } from "@/hooks/useVehicleMapping"
import { useVehicleNavigation } from "@/hooks/useVehicleNavigation"
import VehicleCard from "@/components/vehicles/VehicleCard"

/** Aperçu de la flotte sur l'accueil : un véhicule par modèle, 4 au maximum. Masqué si rien à montrer. */
export default function FeaturedVehicles() {
  const t = useTranslations("featured")
  const locale = useLocale()
  const { vehicles, loading, error } = useVehicles({ isAvailable: true })
  const { cars } = useVehiclesMapping(vehicles)
  const { navigateToVehicle } = useVehicleNavigation()

  if (loading || error) return null

  // Un seul exemplaire par modèle
  const seen = new Set<string>()
  const picks = cars
    .map((car, i) => ({ car, vehicle: vehicles[i] }))
    .filter(({ car }) => {
      const key = `${car.brand}|${car.model}`.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, 4)

  if (picks.length === 0) return null

  return (
    <section className="w-full px-4 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="eyebrow">{t("eyebrow")}</span>
            <h2 className="text-glow-blue mt-3 font-montserrat text-3xl font-bold tracking-tight sm:text-4xl">{t("title")}</h2>
            <p className="mt-2 max-w-xl font-montserrat text-white/60">{t("description")}</p>
          </div>
          <Link
            href={`/${locale}/vehicules`}
            className="glass inline-flex shrink-0 items-center gap-2 self-start rounded-xl px-4 py-2.5 font-montserrat text-sm font-semibold text-white transition-colors hover:border-[#4d7bff]/50 md:self-auto"
          >
            {t("cta")}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {picks.map(({ car, vehicle }) => (
            <VehicleCard key={vehicle.id} car={car} onClick={() => navigateToVehicle(vehicle)} />
          ))}
        </div>
      </div>
    </section>
  )
}
