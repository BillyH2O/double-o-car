"use client"

import { useEffect } from 'react'
import { TONE_LABELS, type FleetTone } from '@/lib/fleet/status'
import { TONE_STYLES } from './utils'

/** Panneau latéral (plein écran sur mobile). */
export function Drawer({ title, subtitle, onClose, children, footer }: {
  title: React.ReactNode
  subtitle?: React.ReactNode
  onClose: () => void
  children: React.ReactNode
  footer?: React.ReactNode
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <>
      <div className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-[2px] lg:bg-black/20" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        className="fixed inset-x-0 bottom-0 z-[70] flex max-h-[92dvh] flex-col rounded-t-3xl bg-solid text-ink shadow-2xl ring-1 ring-tint/10 sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[460px] sm:rounded-none sm:rounded-l-3xl animate-in slide-in-from-bottom sm:slide-in-from-right duration-200"
      >
        <header className="flex items-start gap-3 border-b border-tint/10 px-5 pb-4 pt-5">
          <button
            type="button"
            onClick={onClose}
            className="-ml-2 inline-flex shrink-0 items-center gap-1 rounded-full py-2 pl-2 pr-3 text-sm font-medium text-ink/70 transition-colors hover:bg-tint/10 hover:text-ink"
            aria-label="Retour"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" /></svg>
            Retour
          </button>
          <div className="min-w-0 flex-1 pt-1">
            <h2 className="truncate text-lg font-semibold">{title}</h2>
            {subtitle && <div className="mt-1 text-sm text-ink/60">{subtitle}</div>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-ink/60 transition-colors hover:bg-tint/10 hover:text-ink"
            aria-label="Fermer"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="border-t border-tint/10 px-5 py-4">{footer}</footer>}
      </aside>
    </>
  )
}

export function StatusChip({ tone, label }: { tone: FleetTone; label?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${TONE_STYLES[tone].chip}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${TONE_STYLES[tone].dot}`} />
      {label ?? TONE_LABELS[tone]}
    </span>
  )
}

export function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="mb-5">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink/45">{title}</h3>
        {action}
      </div>
      <div className="rounded-2xl bg-tint/[0.05] p-3.5 ring-1 ring-tint/[0.08]">{children}</div>
    </section>
  )
}

export function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1 text-sm">
      <span className="shrink-0 text-ink/55">{label}</span>
      <span className="min-w-0 text-right font-medium text-ink">{children}</span>
    </div>
  )
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-ink/65">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-ink/45">{hint}</span>}
    </label>
  )
}

export const inputCls =
  'w-full rounded-xl bg-tint/[0.07] px-3 py-2.5 text-sm text-ink placeholder-ink/30 ring-1 ring-inset ring-tint/15 transition focus:bg-tint/10 focus:outline-none focus:ring-2 focus:ring-[#3b6bff] [&_option]:bg-surface [&_option]:text-ink'

export function Btn({
  children,
  variant = 'primary',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' | 'success' | 'warning' }) {
  const styles = {
    primary: 'bg-[#003CF0] hover:bg-[#1f55ff] text-white',
    ghost: 'bg-tint/[0.07] hover:bg-tint/[0.13] text-ink ring-1 ring-inset ring-tint/10',
    danger: 'bg-red-500/15 hover:bg-red-500/25 text-red-300 ring-1 ring-inset ring-red-400/30',
    success: 'bg-emerald-500 hover:bg-emerald-400 text-white',
    warning: 'bg-yellow-300 hover:bg-yellow-200 text-yellow-950',
  }[variant]
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`}
    >
      {children}
    </button>
  )
}

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div className="mb-3 rounded-xl bg-red-500/15 px-3 py-2.5 text-sm text-red-200 ring-1 ring-inset ring-red-400/30">{message}</div>
  )
}
