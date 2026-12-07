import { CalendarDays, Copy, Pencil, Trash2 } from "lucide-react"
import { Vehicle } from "@/types"
import { useRouter } from "next/navigation"
import VehicleImageFrame from "@/components/vehicles/VehicleImageFrame"

interface VehiclesTableProps {
  vehicles: Vehicle[]
  onDelete: (id: string) => void
  onDuplicate: (id: string) => void
  /** Véhicule en cours de duplication (bouton désactivé). */
  duplicatingId?: string | null
  /** Copie tout juste créée, mise en évidence. */
  highlightId?: string | null
}

/**
 * Liste compacte des véhicules : une ligne par véhicule (photo cadrée à taille fixe,
 * modèle, plaque, prix, statut) et des actions en icônes, pour voir tout le parc d'un coup
 * d'œil même sur téléphone.
 */
export function VehiclesTable({ vehicles, onDelete, onDuplicate, duplicatingId, highlightId }: VehiclesTableProps) {
  const router = useRouter()

  if (vehicles.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6">
        <div className="py-8 text-center font-montserrat text-ink/60">Aucun véhicule</div>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
      <div className="hidden grid-cols-[96px_minmax(0,1fr)_70px_80px_90px_150px] items-center gap-3 border-b border-tint/20 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-ink/60 md:grid">
        <span>Photo</span>
        <span>Véhicule</span>
        <span>Année</span>
        <span>Prix/jour</span>
        <span>Statut</span>
        <span className="text-right">Actions</span>
      </div>
      <ul className="divide-y divide-tint/10">
        {vehicles.map((vehicle) => (
          <VehicleRow
            key={vehicle.id}
            vehicle={vehicle}
            onEdit={() => router.push(`/admin/vehicles/${vehicle.id}`)}
            onCalendar={() => router.push(`/admin/vehicles/${vehicle.id}/calendar`)}
            onDelete={() => onDelete(vehicle.id)}
            onDuplicate={() => onDuplicate(vehicle.id)}
            duplicating={duplicatingId === vehicle.id}
            highlighted={highlightId === vehicle.id}
          />
        ))}
      </ul>
    </div>
  )
}

interface VehicleRowProps {
  vehicle: Vehicle
  onEdit: () => void
  onCalendar: () => void
  onDelete: () => void
  onDuplicate: () => void
  duplicating: boolean
  highlighted: boolean
}

const iconBtn =
  "flex h-8 w-8 items-center justify-center rounded-lg text-ink/70 transition-colors hover:bg-tint/10 hover:text-ink disabled:cursor-wait disabled:opacity-50"

function VehicleRow({ vehicle, onEdit, onCalendar, onDelete, onDuplicate, duplicating, highlighted }: VehicleRowProps) {
  return (
    <li
      id={`vehicle-${vehicle.id}`}
      className={`grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-3 py-2 transition-colors duration-700 md:grid-cols-[96px_minmax(0,1fr)_70px_80px_90px_150px] md:px-4 ${
        highlighted ? "bg-[#003CF0]/30" : "hover:bg-tint/5"
      }`}
    >
      {/* Photo : même cadre pour tous, voiture centrée */}
      <button type="button" onClick={onEdit} className="row-span-2 rounded-lg bg-tint/[0.06] md:row-span-1" aria-label="Modifier">
        <VehicleImageFrame src={vehicle.image} alt={`${vehicle.brand} ${vehicle.model}`} ratio={16 / 10} fill={0.9} sizes="96px" />
      </button>

      <button type="button" onClick={onEdit} className="min-w-0 text-left font-montserrat text-ink">
        <span className="block truncate text-sm">
          <span className="font-semibold">{vehicle.brand}</span> {vehicle.model}
          <span className="text-ink/50 md:hidden"> · {vehicle.year}</span>
        </span>
        {vehicle.licensePlate ? (
          <span className="mt-0.5 inline-block rounded border border-tint/30 bg-tint/10 px-1 py-px font-mono text-[11px] tracking-wider text-ink">
            {vehicle.licensePlate}
          </span>
        ) : (
          <span className="mt-0.5 block text-[11px] italic text-ink/40">Sans immatriculation</span>
        )}
      </button>

      <span className="hidden font-montserrat text-sm text-ink md:block">{vehicle.year}</span>

      <span className="text-right font-montserrat text-sm font-semibold text-ink md:text-left">
        {Number(vehicle.pricePerDay)}€<span className="font-normal text-ink/50 md:hidden">/j</span>
      </span>

      <span className="hidden md:block">
        <Status on={vehicle.isAvailable} />
      </span>

      {/* Mobile : statut + actions sur la 2e ligne */}
      <div className="col-span-2 flex items-center justify-between gap-2 md:col-span-1 md:justify-end">
        <span className="md:hidden">
          <Status on={vehicle.isAvailable} />
        </span>
        <div className="flex items-center gap-0.5">
          <button type="button" onClick={onEdit} className={iconBtn} title="Modifier" aria-label="Modifier">
            <Pencil className="h-4 w-4" />
          </button>
          <button type="button" onClick={onCalendar} className={iconBtn} title="Calendrier" aria-label="Calendrier">
            <CalendarDays className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            disabled={duplicating}
            className={iconBtn}
            title="Dupliquer (sans l'immatriculation ni les réservations)"
            aria-label="Dupliquer"
          >
            <Copy className={`h-4 w-4 ${duplicating ? "animate-pulse" : ""}`} />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className={`${iconBtn} hover:!bg-red-500/10 hover:!text-red-500`}
            title="Supprimer"
            aria-label="Supprimer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </li>
  )
}

function Status({ on }: { on: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-montserrat text-[11px] font-medium ${
        on ? "bg-green-500/15 text-green-500" : "bg-red-500/15 text-red-500"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${on ? "bg-green-500" : "bg-red-500"}`} />
      {on ? "En ligne" : "Masqué"}
    </span>
  )
}
