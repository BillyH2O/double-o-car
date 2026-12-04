import { Vehicle } from "@/types"
import { useTranslations } from "next-intl"

interface VehicleDescriptionProps {
  vehicle: Vehicle
}

export function VehicleDescription({ vehicle }: VehicleDescriptionProps) {
  const t = useTranslations("vehicle")
  
  if (!vehicle.bio) return null

  return (
    <div className="glass rounded-2xl p-4 sm:p-5">
      <h2 className="text-white font-montserrat text-base sm:text-lg font-semibold mb-3">{t("description")}</h2>
      <p className="text-white/80 font-montserrat text-sm sm:text-base leading-relaxed">{vehicle.bio}</p>
    </div>
  )
}

