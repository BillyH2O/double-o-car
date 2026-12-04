"use client"

import { Moon, Sun } from "lucide-react"
import { useLocale } from "next-intl"
import { useSiteTheme } from "./useSiteTheme"

const LABELS: Record<string, { light: string; dark: string }> = {
  fr: { light: "Passer en mode jour", dark: "Passer en mode nuit" },
  en: { light: "Switch to light mode", dark: "Switch to dark mode" },
  nl: { light: "Naar lichte modus", dark: "Naar donkere modus" },
}

/** Bouton soleil / lune qui bascule le site entre mode nuit (par défaut) et mode jour. */
export function SiteThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggle } = useSiteTheme()
  const locale = useLocale()
  const l = LABELS[locale] ?? LABELS.fr
  const label = theme === "dark" ? l.light : l.dark

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={`glass inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white transition-colors hover:border-[#4d7bff]/50 ${className}`}
    >
      {theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
    </button>
  )
}
