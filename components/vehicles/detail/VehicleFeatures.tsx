import { Vehicle } from "@/types"
import { useTranslations } from "next-intl"

interface VehicleFeaturesProps {
  vehicle: Vehicle
}

export function VehicleFeatures({ vehicle }: VehicleFeaturesProps) {
  const t = useTranslations("vehicle")
  
  if (!vehicle.features || vehicle.features.length === 0) return null

  return (
    <div className="glass rounded-2xl p-4 sm:p-5">
      <h2 className="text-white font-montserrat text-base sm:text-lg font-semibold mb-3">{t("equipment")}</h2>
      <div className="flex flex-wrap gap-2">
        {vehicle.features.map((feature, index) => (
          <span
            key={index}
            className="bg-[#003CF0]/20 ring-1 ring-inset ring-[#4d7bff]/40 text-[#dbe4ff] px-3 py-1 rounded-full text-sm font-montserrat"
          >
            {feature}
          </span>
        ))}
      </div>
    </div>
  )
}

