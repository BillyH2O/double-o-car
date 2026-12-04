"use client"

import { ChevronDown, RotateCcw } from "lucide-react"
import { useTranslations } from "next-intl"

const FUEL_TYPES = ["ESSENCE", "DIESEL", "ELECTRIC", "HYBRID", "HYBRID_PLUGIN"] as const

type Filters = { brand: string; fuelType: string; transmission: string }

interface VehicleFiltersProps {
  filters: Filters
  onFiltersChange: (filters: Filters) => void
  allBrands: string[]
}

const optionClassName = "bg-[#060b1d] text-white"

/** Filtres en ligne (marque, carburant, boîte), au-dessus de la grille de véhicules. */
export default function VehicleFilters({ filters, onFiltersChange, allBrands }: VehicleFiltersProps) {
  const t = useTranslations("vehicleFilters")
  const active = Boolean(filters.brand || filters.fuelType || filters.transmission)

  const select = (
    label: string,
    key: keyof Filters,
    options: { value: string; label: string }[]
  ) => (
    <label className="relative block min-w-0 sm:flex-none">
      <span className="sr-only">{label}</span>
      <select
        value={filters[key]}
        onChange={(e) => onFiltersChange({ ...filters, [key]: e.target.value })}
        className={`h-10 w-full sm:w-auto cursor-pointer appearance-none rounded-full border bg-black/40 pl-4 pr-9 font-montserrat text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[#4d7bff]/50 ${
          filters[key]
            ? "border-[#4d7bff]/70 text-white"
            : "border-[rgb(150_175_255/0.16)] text-white/80 hover:border-[#4d7bff]/50"
        }`}
      >
        <option value="" className={optionClassName}>
          {label} : {t("all")}
        </option>
        {options.map((o) => (
          <option key={o.value} value={o.value} className={optionClassName}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
    </label>
  )

  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
      {select(t("brand"), "brand", allBrands.map((b) => ({ value: b, label: b })))}
      {select(t("fuelType"), "fuelType", FUEL_TYPES.map((f) => ({ value: f, label: t(`fuel.${f}`) })))}
      {select(t("transmission"), "transmission", [
        { value: "AUTOMATIC", label: t("automatic") },
        { value: "MANUAL", label: t("manual") },
      ])}
      {active && (
        <button
          type="button"
          onClick={() => onFiltersChange({ brand: "", fuelType: "", transmission: "" })}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-3 font-montserrat text-sm text-white/70 transition-colors hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {t("reset")}
        </button>
      )}
    </div>
  )
}
