"use client"

import Link from "next/link"
import { ArrowLeft } from "lucide-react"

interface AdminHeaderProps {
  title: string
  description?: React.ReactNode
  /** Lien « Retour » affiché au-dessus du titre (omis pour les pages de premier niveau). */
  backUrl?: string
  backLabel?: string
  rightAction?: React.ReactNode
}

/** En-tête de page du panel admin (titre, description, actions). */
export function AdminHeader({ title, description, backUrl, backLabel = "Retour", rightAction }: AdminHeaderProps) {
  return (
    <div className="mb-6">
      {backUrl && (
        <Link
          href={backUrl}
          className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted-ink transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          {backLabel}
        </Link>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight text-ink">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted-ink">{description}</p>}
        </div>
        {rightAction && <div className="flex shrink-0 items-center gap-2">{rightAction}</div>}
      </div>
    </div>
  )
}
