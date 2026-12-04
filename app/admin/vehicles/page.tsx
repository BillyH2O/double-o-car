"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAdminVehicles } from "@/hooks/useAdminVehicles"
import { useDeleteVehicle } from "@/hooks/useDeleteVehicle"
import Loader from "@/components/ui/Loader"
import { AdminHeader } from "@/components/admin/shared/AdminHeader"
import { VehiclesTable } from "@/components/admin/vehicles/VehiclesTable"

export default function AdminVehiclesPage() {
  const router = useRouter()
  const { vehicles, loading, error, refetch } = useAdminVehicles()
  const { deleteVehicle } = useDeleteVehicle()
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null)
  const [highlightId, setHighlightId] = useState<string | null>(null)

  const handleDuplicate = async (id: string) => {
    setDuplicatingId(id)
    try {
      const res = await fetch(`/api/admin/vehicles/${id}/duplicate`, { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Impossible de dupliquer ce véhicule')
      await refetch()
      setHighlightId(data.id)
      // Amène la copie à l'écran, puis retire la mise en évidence
      setTimeout(() => {
        document.getElementById(`vehicle-${data.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 100)
      setTimeout(() => setHighlightId(null), 2500)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Impossible de dupliquer ce véhicule')
    } finally {
      setDuplicatingId(null)
    }
  }

  const handleDelete = async (id: string) => {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce véhicule ?')) {
      const success = await deleteVehicle(id)
      if (success) {
        refetch()
      }
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <AdminHeader
        title="Véhicules"
        description="Ajoutez, modifiez ou dupliquez les véhicules de la flotte."
        rightAction={
          <button
            onClick={() => router.push('/admin/vehicles/new')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#003CF0] px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1f55ff]"
          >
            + Ajouter un véhicule
          </button>
        }
      />

      {loading && (
        <div className="py-12 text-center">
          <Loader />
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-red-500/40 bg-red-500/10 p-4">
          <p className="text-sm text-red-300">{error}</p>
        </div>
      )}

      {!loading && !error && (
        <VehiclesTable
          vehicles={vehicles}
          onDelete={handleDelete}
          onDuplicate={handleDuplicate}
          duplicatingId={duplicatingId}
          highlightId={highlightId}
        />
      )}
    </div>
  )
}
