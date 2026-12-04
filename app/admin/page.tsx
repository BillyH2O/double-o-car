"use client"

import { AdminHeader } from "@/components/admin/shared/AdminHeader"
import { AdminDashboard } from "@/components/admin/dashboard/AdminDashboard"

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <AdminHeader title="Tableau de bord" description="Vue d'ensemble de l'activité et accès rapides." />
      <AdminDashboard />
    </div>
  )
}
