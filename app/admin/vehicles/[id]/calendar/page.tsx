"use client"

import { useRouter, useParams } from "next/navigation"
import { useVehicle } from "@/hooks/useVehicle"
import VehicleCalendar from "@/components/admin/VehicleCalendar"
import Loader from "@/components/ui/Loader"
import { VehicleCalendarHeader } from "@/components/admin/vehicles/VehicleCalendarHeader"

export default function VehicleCalendarPage() {
  const router = useRouter()
  const params = useParams()
  const id = params?.id as string

  const { vehicle, loading, error } = useVehicle(id)

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader />
      </div>
    )
  }

  if (error || !vehicle) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-center">
          <p className="mb-4 text-red-300">{error || 'Véhicule non trouvé'}</p>
          <button
            onClick={() => router.push('/admin/vehicles')}
            className="bg-[#003CF0] text-white px-6 py-2 rounded-lg font-montserrat"
          >
            Retour
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl">
      <VehicleCalendarHeader vehicle={vehicle} />
      <VehicleCalendar vehicle={vehicle} />
    </div>
  )
}

