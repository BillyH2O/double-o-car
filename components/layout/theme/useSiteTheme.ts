"use client"

import { useCallback, useEffect, useState } from "react"

export type SiteTheme = "dark" | "light"

const KEY = "site-theme"
const EVENT = "site-theme-change"

/** Script inline : pose le thème du site sur <html> avant le premier rendu (pas de flash). Sombre par défaut. */
export const SITE_THEME_SCRIPT = `try{var t=localStorage.getItem('${KEY}');document.documentElement.dataset.siteTheme=t==='light'?'light':'dark'}catch(e){document.documentElement.dataset.siteTheme='dark'}`

export function useSiteTheme() {
  const [theme, setThemeState] = useState<SiteTheme>("dark")

  useEffect(() => {
    const read = () => setThemeState(document.documentElement.dataset.siteTheme === "light" ? "light" : "dark")
    read()
    // Garde synchronisés les interrupteurs (barre du haut et menu mobile)
    window.addEventListener(EVENT, read)
    return () => window.removeEventListener(EVENT, read)
  }, [])

  const setTheme = useCallback((t: SiteTheme) => {
    document.documentElement.dataset.siteTheme = t
    try {
      localStorage.setItem(KEY, t)
    } catch {}
    window.dispatchEvent(new Event(EVENT))
  }, [])

  const toggle = useCallback(() => setTheme(theme === "dark" ? "light" : "dark"), [theme, setTheme])

  return { theme, setTheme, toggle }
}
