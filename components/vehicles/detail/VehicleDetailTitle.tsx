import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { Vehicle } from "@/types"

interface VehicleDetailTitleProps {
  vehicle: Vehicle
}

/** Titre de la fiche sur grand écran, avec retour à la liste. */
export function VehicleDetailTitle({ vehicle }: VehicleDetailTitleProps) {
  const locale = useLocale()
  const tNav = useTranslations("navbar")

  return (
    <div className="hidden lg:block">
      <Link
        href={`/${locale}/vehicules`}
        className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-white/60 transition-colors hover:text-white"
      >
        <ChevronLeft className="h-4 w-4" />
        {tNav("vehiclesLabel")}
      </Link>
      <div className="flex items-baseline gap-3">
        <h1 className="font-montserrat text-3xl font-semibold text-white">
          {vehicle.brand} <span className="font-bold">{vehicle.model}</span>
        </h1>
        <span className="font-montserrat text-lg text-white/50">{vehicle.year}</span>
      </div>
    </div>
  )
}
