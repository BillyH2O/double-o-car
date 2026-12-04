import { useRouter } from "next/navigation"

interface FormActionsProps {
  isNew: boolean
  saving: boolean
}

export function FormActions({ isNew, saving }: FormActionsProps) {
  const router = useRouter()

  return (
    <div className="flex gap-2">
      <button
        type="submit"
        disabled={saving}
        className="h-10 flex-1 rounded-lg bg-[#003CF0] text-sm font-semibold text-white transition-colors hover:bg-[#1f55ff] disabled:opacity-50"
      >
        {saving ? "Enregistrement…" : isNew ? "Créer le véhicule" : "Enregistrer"}
      </button>
      <button
        type="button"
        onClick={() => router.push("/admin/vehicles")}
        className="h-10 rounded-lg px-4 text-sm font-semibold text-ink ring-1 ring-inset ring-line hover:bg-tint/10"
      >
        Annuler
      </button>
    </div>
  )
}
