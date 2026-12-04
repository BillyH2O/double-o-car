"use client"

import { useCallback, useEffect, useState } from "react"

export type AdminTheme = "dark" | "light"

const KEY = "admin-theme"
const EVENT = "admin-theme-change"

/** Script inline : pose le thème sur <html> avant le premier rendu (pas de flash). Sombre par défaut. */
export const ADMIN_THEME_SCRIPT = `try{var t=localStorage.getItem('${KEY}');document.documentElement.dataset.adminTheme=t==='light'?'light':'dark'}catch(e){document.documentElement.dataset.adminTheme='dark'}`

export function useAdminTheme() {
  const [theme, setThemeState] = useState<AdminTheme>("dark")

  useEffect(() => {
    const read = () => setThemeState(document.documentElement.dataset.adminTheme === "light" ? "light" : "dark")
    read()
    // Garde synchronisés tous les interrupteurs de la page
    window.addEventListener(EVENT, read)
    return () => window.removeEventListener(EVENT, read)
  }, [])

  const setTheme = useCallback((t: AdminTheme) => {
    document.documentElement.dataset.adminTheme = t
    try {
      localStorage.setItem(KEY, t)
    } catch {}
    window.dispatchEvent(new Event(EVENT))
  }, [])

  const toggle = useCallback(() => setTheme(theme === "dark" ? "light" : "dark"), [theme, setTheme])

  return { theme, setTheme, toggle }
}
