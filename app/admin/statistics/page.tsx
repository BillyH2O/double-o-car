"use client"

import { AdminHeader } from "@/components/admin/shared/AdminHeader"
import { StatisticsDashboard } from "@/components/admin/stats/StatisticsDashboard"

export default function StatisticsPage() {
  return (
    <div className="mx-auto max-w-[1400px]">
      <AdminHeader title="Statistiques" description="Chiffre d'affaires, occupation, réservations et tendances de la flotte." />
      <StatisticsDashboard />
    </div>
  )
}
