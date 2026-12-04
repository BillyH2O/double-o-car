import { Vehicle } from "@/types"
import SearchForm from "@/components/form/SearchForm"
import VehicleCalendar from "@/components/admin/VehicleCalendar"
import CheckoutButton from "@/components/checkout/CheckoutButton"
import { useVehicleAvailability } from "@/hooks/useVehicleAvailability"
import { AvailabilityStatus } from "./AvailabilityStatus"
import { useTranslations } from "next-intl"

interface VehicleDetailSidebarProps {
  vehicle: Vehicle
  slug: string
  startDate?: string
  endDate?: string
  pickupLocation?: string
  returnLocation?: string
}

export function VehicleDetailSidebar({
  vehicle,
  slug,
  startDate,
  endDate,
  pickupLocation,
  returnLocation,
}: VehicleDetailSidebarProps) {
  const t = useTranslations("vehicle")
  const { available: isAvailable, loading: checkingAvailability, price } = useVehicleAvailability({
    slug,
    startDate,
    endDate,
  })

  return (
    <aside className="w-full space-y-5 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1">
      {/* Carte de réservation */}
      <div className="glass rounded-2xl p-4 sm:p-5">
        <div className="mb-4 flex items-baseline gap-1.5">
          <span className="font-montserrat text-3xl font-bold text-white">{Number(vehicle.pricePerDay)}€</span>
          <span className="font-montserrat text-sm text-white/60">{t("perDay")}</span>
        </div>

        <SearchForm bare redirectTo={`/vehicules/${slug}`} />

        {(startDate && endDate) || price ? (
          <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
            {startDate && endDate && (
              <AvailabilityStatus checkingAvailability={checkingAvailability} isAvailable={isAvailable} />
            )}
            {price && (
              <div className="flex items-center justify-between">
                <span className="font-montserrat text-sm text-white/70">{t("totalPrice")}</span>
                <span className="font-montserrat text-2xl font-bold text-white">{price.totalPrice}€</span>
              </div>
            )}
            {vehicle && startDate && endDate && isAvailable && (
              <CheckoutButton
                vehicleId={vehicle.id}
                startDate={startDate}
                endDate={endDate}
                pickupLocation={pickupLocation}
                returnLocation={returnLocation}
              />
            )}
          </div>
        ) : (
          <p className="mt-4 rounded-xl bg-yellow-500/10 px-3 py-2.5 text-center font-montserrat text-sm text-yellow-300 ring-1 ring-inset ring-yellow-500/30">
            {t("selectDatesMessage")}
          </p>
        )}
      </div>

      <div className="glass rounded-2xl p-4 sm:p-5">
        <h2 className="mb-3 font-montserrat text-base font-semibold text-white sm:text-lg">{t("availabilities")}</h2>
        <VehicleCalendar
          vehicle={vehicle}
          compact={true}
          showStats={false}
          showAddButton={false}
          showPeriodsList={false}
        />
      </div>
    </aside>
  )
}
