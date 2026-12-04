"use client"

import Image from "next/image"
import { useState } from "react"
import { ArrowRight } from "lucide-react"
import VehicleImageFrame from "./VehicleImageFrame"
import { Car } from "@/types"
import { useTranslations } from "next-intl"
import { translateTransmission } from "@/lib/utils/transmissionTranslations"

interface VehicleCardProps {
  car: Car
  onClick: () => void
}

/** Carte véhicule compacte pour la grille : photo, modèle, caractéristiques, prix. */
export default function VehicleCard({ car, onClick }: VehicleCardProps) {
  const t = useTranslations("vehicle")
  const tFilters = useTranslations("vehicleFilters")
  const [logoOk, setLogoOk] = useState(true)
  const specs = [String(car.year), translateTransmission(car.transmission, tFilters), car.fuel].filter(Boolean)

  return (
    <div
      role="link"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onClick())}
      className="glass glass-hover group flex cursor-pointer flex-col overflow-hidden rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#4d7bff]"
    >
      <div className="relative bg-linear-to-b from-[#003CF0]/10 to-transparent px-4 pt-4">
        <VehicleImageFrame
          src={car.image}
          alt={`${car.brand} ${car.model}`}
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 33vw, 300px"
          className="transition-transform duration-500 group-hover:scale-[1.04]"
        />
      </div>

      <div className="flex flex-1 flex-col p-4 pt-3">
        <div className="flex items-center gap-2">
          {logoOk && car.logo && (
            <Image
              src={car.logo}
              alt=""
              width={24}
              height={24}
              onError={() => setLogoOk(false)}
              className={`h-6 w-6 shrink-0 object-contain ${car.brand === "Dacia" ? "brightness-0 invert" : ""}`}
            />
          )}
          <h3 className="truncate font-montserrat text-base text-white/80">
            {car.brand} <span className="font-semibold text-white">{car.model}</span>
          </h3>
        </div>

        <p className="mt-1 truncate font-montserrat text-xs text-white/50">{specs.join(" · ")}</p>

        <div className="mt-4 flex items-end justify-between gap-3 border-t border-white/10 pt-3">
          <p className="font-montserrat leading-none">
            <span className="text-xl font-bold text-white">{car.pricePerDay}€</span>
            <span className="ml-1 text-xs text-white/50">{t("perDay")}</span>
          </p>
          <span className="btn-glow inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-montserrat text-xs font-semibold">
            {t("view")}
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </div>
  )
}
