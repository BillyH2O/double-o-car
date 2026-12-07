import Link from "next/link"
import { ArrowUpRight, BarChart3, CalendarRange, Car, ClipboardList } from "lucide-react"
import { GlobalStats } from "./GlobalStats"
import { TodayIndicators } from "./TodayIndicators"

export function AdminDashboard() {
  return (
    <div className="space-y-6">
      {/* Centre de pilotage de la flotte */}
      <Link
        href="/admin/planning"
        className="group relative block overflow-hidden rounded-2xl bg-linear-to-br from-[#003CF0] to-[#2a5bff] p-6 text-white shadow-[0_20px_50px_-24px_rgba(0,60,240,0.9)] transition-transform hover:-translate-y-0.5 sm:p-8"
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex items-center justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-white/70">Centre de pilotage</p>
            <h2 className="mt-1 text-2xl font-semibold sm:text-3xl">Planning de la flotte</h2>
            <p className="mt-2 max-w-md text-sm text-white/80">
              Disponibilités en temps réel, locations en cours, départs et retours du jour, retards.
            </p>
          </div>
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20 transition-transform group-hover:translate-x-1">
            <CalendarRange className="h-7 w-7" />
          </span>
        </div>
      </Link>

      {/* Activité du jour */}
      <TodayIndicators />

      {/* Statistiques globales */}
      <GlobalStats />

      {/* Accès rapides */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-ink">Gestion du site</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <DashboardCard
            href="/admin/statistics"
            icon={<BarChart3 className="h-5 w-5" />}
            title="Statistiques"
            description="Graphiques détaillés : CA, occupation, véhicules, clients."
          />
          <DashboardCard
            href="/admin/vehicles"
            icon={<Car className="h-5 w-5" />}
            title="Véhicules"
            description="Ajouter, modifier, dupliquer ou supprimer des véhicules."
          />
          <DashboardCard
            href="/admin/bookings"
            icon={<ClipboardList className="h-5 w-5" />}
            title="Réservations"
            description="Voir et gérer les réservations reçues."
          />
        </div>
      </div>
    </div>
  )
}

interface DashboardCardProps {
  href: string
  icon: React.ReactNode
  title: string
  description: string
}

function DashboardCard({ href, icon, title, description }: DashboardCardProps) {
  return (
    <Link
      href={href}
      className="group flex items-start gap-4 rounded-2xl border border-line bg-surface p-5 shadow-sm transition-colors hover:border-accent-admin/40 hover:bg-raised"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-admin/12 text-accent-admin">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{title}</span>
        <span className="mt-0.5 block text-sm text-muted-ink">{description}</span>
      </span>
      <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-ink transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
    </Link>
  )
}
