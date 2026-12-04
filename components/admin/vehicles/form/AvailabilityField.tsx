import { VehicleFormData } from "@/lib/services/vehicleService"

interface AvailabilityFieldProps {
  formData: VehicleFormData
  updateField: <K extends keyof VehicleFormData>(field: K, value: VehicleFormData[K]) => void
}

/** Interrupteur « visible et réservable sur le site ». */
export function AvailabilityField({ formData, updateField }: AvailabilityFieldProps) {
  const on = formData.isAvailable
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => updateField("isAvailable", !on)}
      className="flex w-full items-center justify-between gap-3 rounded-lg border border-line bg-app px-3 py-2.5 text-left"
    >
      <span>
        <span className="block text-sm font-medium text-ink">Disponible à la location</span>
        <span className="block text-[11px] text-muted-ink">{on ? "Réservable sur le site" : "Masqué des réservations"}</span>
      </span>
      <span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${on ? "bg-emerald-500" : "bg-tint/30"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-[left] ${on ? "left-[18px]" : "left-0.5"}`} />
      </span>
    </button>
  )
}
