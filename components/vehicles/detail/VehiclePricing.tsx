import { Vehicle, Car } from "@/types"
import { useTranslations } from "next-intl"

interface VehiclePricingProps {
  vehicle: Vehicle
  car: Car
}

export function VehiclePricing({ vehicle, car }: VehiclePricingProps) {
  const t = useTranslations("vehicle")
  
  return (
    <div className="glass rounded-2xl p-4 sm:p-5">
      <h2 className="text-white font-montserrat text-base sm:text-lg font-semibold mb-3">{t("pricing")}</h2>
      <div className="space-y-2.5 text-sm sm:text-base">
        <div className="flex justify-between items-center">
          <span className="text-white/80 font-montserrat">{t("pricePerDay")}</span>
          <span className="text-white font-montserrat font-bold text-lg">{car.pricePerDay}€</span>
        </div>
        {vehicle.pricePerWeek && (
          <div className="flex justify-between items-center">
            <span className="text-white/80 font-montserrat">{t("pricePerWeek")}</span>
            <span className="text-white font-montserrat font-bold text-lg">{Number(vehicle.pricePerWeek)}€</span>
          </div>
        )}
        {vehicle.pricePerMonth && (
          <div className="flex justify-between items-center">
            <span className="text-white/80 font-montserrat">{t("pricePerMonth")}</span>
            <span className="text-white font-montserrat font-bold text-lg">{Number(vehicle.pricePerMonth)}€</span>
          </div>
        )}
      </div>
    </div>
  )
}

