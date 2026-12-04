"use client"

import { AdminHeader } from "@/components/admin/shared/AdminHeader"
import { FleetPlanning } from "@/components/admin/fleet/FleetPlanning"

export default function FleetPlanningPage() {
  return (
    <div className="min-h-screen bg-linear-to-b from-[#001141] via-[#001a5c] to-[#000824] font-montserrat">
      <AdminHeader title="Planning de la flotte" backUrl="/admin" />
      <main className="px-3 pb-10 pt-20 sm:px-6 sm:pt-24">
        <div className="mx-auto max-w-[1680px]">
          <FleetPlanning />
        </div>
      </main>
    </div>
  )
}
