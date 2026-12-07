"use client"

import { AdminHeader } from "@/components/admin/shared/AdminHeader"
import { FleetPlanning } from "@/components/admin/fleet/FleetPlanning"

export default function FleetPlanningPage() {
  return (
    <div className="mx-auto max-w-[1680px]">
      <div className="fleet-page-header">
        <AdminHeader title="Planning de la flotte" description="Disponibilités, locations en cours, départs et retours." />
      </div>
      <FleetPlanning />
    </div>
  )
}
