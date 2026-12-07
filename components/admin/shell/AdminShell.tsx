"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  CalendarRange,
  Car,
  BarChart3,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Sun,
  X,
} from "lucide-react"
import { useAdminTheme } from "./useAdminTheme"

const NAV = [
  { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard, exact: true },
  { href: "/admin/statistics", label: "Statistiques", icon: BarChart3 },
  { href: "/admin/planning", label: "Planning", icon: CalendarRange },
  { href: "/admin/bookings", label: "Réservations", icon: ClipboardList },
  { href: "/admin/vehicles", label: "Véhicules", icon: Car },
]

const CRUMBS: Record<string, string> = {
  admin: "Tableau de bord",
  planning: "Planning",
  statistics: "Statistiques",
  bookings: "Réservations",
  vehicles: "Véhicules",
  calendar: "Calendrier",
  new: "Nouveau",
}

function isActive(pathname: string, href: string, exact?: boolean) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(href + "/")
}

/** Mise en page du panel admin : sidebar fixe (tiroir sur mobile) + barre supérieure. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/admin"
  const [open, setOpen] = useState(false)

  return (
    <div className="min-h-dvh">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-line bg-chrome lg:flex">
        <SidebarContent pathname={pathname} />
      </aside>

      {/* Sidebar mobile */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] border-r border-line bg-chrome shadow-2xl animate-in slide-in-from-left duration-200">
            <SidebarContent pathname={pathname} onClose={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <Topbar pathname={pathname} onMenu={() => setOpen(true)} />
        <main className="admin-main px-4 pb-12 pt-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  )
}

function SidebarContent({ pathname, onClose }: { pathname: string; onClose?: () => void }) {
  const router = useRouter()
  const [leaving, setLeaving] = useState(false)

  const logout = async () => {
    setLeaving(true)
    try {
      await fetch("/api/admin/auth", { method: "DELETE" })
    } finally {
      router.push("/admin/login")
      router.refresh()
    }
  }

  return (
    <div className="flex w-full flex-col">
      <div className="flex h-16 items-center gap-3 border-b border-line px-4">
        <Link href="/admin" className="flex min-w-0 flex-1 items-center gap-3">
          {/* Logo seul, à ses proportions d'origine ; version claire en thème clair */}
          <Image src="/logo.png" alt="" width={567} height={321} sizes="64px" className="admin-logo-dark h-9 w-auto max-w-none shrink-0" />
          <Image src="/logo-light.png" alt="" width={567} height={321} sizes="64px" className="admin-logo-light h-9 w-auto max-w-none shrink-0" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold leading-tight text-ink">Double-O Car</span>
            <span className="block text-xs leading-tight text-muted-ink">Administration</span>
          </span>
        </Link>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Fermer le menu" className="rounded-lg p-1.5 text-muted-ink hover:bg-tint/10 hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
        <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-wider text-muted-ink">Menu</p>
        {NAV.map(({ href, label, icon: Icon, exact }) => {
          const active = isActive(pathname, href, exact)
          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              aria-current={active ? "page" : undefined}
              className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active ? "bg-accent-admin/15 text-ink" : "text-muted-ink hover:bg-tint/[0.07] hover:text-ink"
              }`}
            >
              <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? "text-accent-admin" : "text-muted-ink group-hover:text-ink"}`} strokeWidth={2} />
              {label}
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-accent-admin" />}
            </Link>
          )
        })}
      </nav>

      <div className="space-y-0.5 border-t border-line p-3">
        <ThemeSwitch />
        <Link
          href="/"
          onClick={onClose}
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-ink transition-colors hover:bg-tint/[0.07] hover:text-ink"
        >
          <ExternalLink className="h-[18px] w-[18px]" />
          Voir le site
        </Link>
        <button
          type="button"
          onClick={logout}
          disabled={leaving}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-ink transition-colors hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
        >
          <LogOut className="h-[18px] w-[18px]" />
          {leaving ? "Déconnexion…" : "Se déconnecter"}
        </button>
      </div>
    </div>
  )
}

/** Interrupteur segmenté Sombre / Clair. */
function ThemeSwitch() {
  const { theme, setTheme } = useAdminTheme()
  return (
    <div className="mb-2 grid grid-cols-2 gap-1 rounded-lg bg-tint/[0.07] p-1 ring-1 ring-inset ring-line">
      {(
        [
          ["dark", "Sombre", Moon],
          ["light", "Clair", Sun],
        ] as const
      ).map(([value, label, Icon]) => (
        <button
          key={value}
          type="button"
          onClick={() => setTheme(value)}
          aria-pressed={theme === value}
          className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors ${
            theme === value ? "bg-surface text-ink shadow-sm ring-1 ring-line" : "text-muted-ink hover:text-ink"
          }`}
        >
          <Icon className="h-3.5 w-3.5" />
          {label}
        </button>
      ))}
    </div>
  )
}

function Topbar({ pathname, onMenu }: { pathname: string; onMenu: () => void }) {
  const { theme, toggle } = useAdminTheme()
  const parts = pathname.split("/").filter(Boolean)
  const crumbs = parts.map((p, i) => ({
    href: "/" + parts.slice(0, i + 1).join("/"),
    label: CRUMBS[p] ?? (parts[i - 1] === "vehicles" ? "Fiche véhicule" : p),
  }))

  return (
    <header className="admin-topbar sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-chrome/80 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <button type="button" onClick={onMenu} aria-label="Ouvrir le menu" className="-ml-1 rounded-lg p-2 text-muted-ink hover:bg-tint/10 hover:text-ink lg:hidden">
        <Menu className="h-5 w-5" />
      </button>

      <nav aria-label="Fil d'Ariane" className="flex min-w-0 flex-1 items-center gap-1.5 text-sm">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1
          return (
            <span key={c.href} className="flex min-w-0 items-center gap-1.5">
              {i > 0 && <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-muted-ink/60 sm:block" />}
              {last ? (
                <span className="truncate font-medium text-ink">{c.label}</span>
              ) : (
                <Link href={c.href} className="hidden truncate text-muted-ink hover:text-ink sm:inline">
                  {c.label}
                </Link>
              )}
            </span>
          )
        })}
      </nav>

      <button
        type="button"
        onClick={toggle}
        aria-label={theme === "dark" ? "Passer en mode clair" : "Passer en mode sombre"}
        title={theme === "dark" ? "Mode clair" : "Mode sombre"}
        className="rounded-lg p-2 text-muted-ink ring-1 ring-inset ring-line transition-colors hover:bg-tint/10 hover:text-ink"
      >
        {theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
      </button>
    </header>
  )
}
