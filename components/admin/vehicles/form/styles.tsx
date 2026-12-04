/** Styles partagés du formulaire véhicule : champs compacts, sections en cartes. */
export const fieldCls =
  "h-9 w-full rounded-lg border border-line bg-app px-3 text-sm text-ink placeholder:text-muted-ink/70 transition focus:border-accent-admin focus:outline-none focus:ring-2 focus:ring-accent-admin/25"

export const textareaCls =
  "w-full rounded-lg border border-line bg-app px-3 py-2 text-sm text-ink placeholder:text-muted-ink/70 transition focus:border-accent-admin focus:outline-none focus:ring-2 focus:ring-accent-admin/25"

export const labelCls = "mb-1 block text-xs font-medium text-muted-ink"

export function FormSection({
  title,
  description,
  action,
  children,
  className = "",
}: {
  title: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={`rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5 ${className}`}>
      <header className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">{title}</h2>
          {description && <p className="mt-0.5 text-xs text-muted-ink">{description}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  )
}

export function Field({ label, children, className = "", hint }: { label: string; children: React.ReactNode; className?: string; hint?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className={labelCls}>{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted-ink">{hint}</span>}
    </label>
  )
}
