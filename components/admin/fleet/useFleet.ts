"use client"

import { useCallback, useEffect, useRef, useState } from 'react'
import type { FleetData } from './types'
import { api, addDays, startOfDay } from './utils'

const POLL_MS = 20_000

/**
 * Données du planning, tenues à jour en continu : rechargement toutes les 20 s
 * quand l'onglet est visible, au retour sur l'onglet, et juste après chaque action.
 * Une réservation faite sur le site apparaît donc d'elle-même.
 */
export function useFleet(from: Date, to: Date) {
  const [data, setData] = useState<FleetData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [syncedAt, setSyncedAt] = useState<number | null>(null)
  const seq = useRef(0)

  const load = useCallback(async () => {
    const id = ++seq.current
    const dayStart = startOfDay(new Date())
    const qs = new URLSearchParams({
      from: from.toISOString(),
      to: to.toISOString(),
      dayStart: dayStart.toISOString(),
      dayEnd: addDays(dayStart, 1).toISOString(),
    })
    try {
      const next = await api<FleetData>(`/api/admin/fleet?${qs}`)
      if (id !== seq.current) return // une requête plus récente a été lancée
      setData(next)
      setError(null)
      setSyncedAt(Date.now())
    } catch (err) {
      if (id !== seq.current) return
      setError(err instanceof Error ? err.message : 'Erreur de chargement')
    } finally {
      if (id === seq.current) setLoading(false)
    }
  }, [from, to])

  useEffect(() => {
    setLoading(true)
    load()
  }, [load])

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === 'visible') load()
    }
    const timer = window.setInterval(tick, POLL_MS)
    window.addEventListener('focus', tick)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', tick)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [load])

  /** Lance une action puis recharge le planning. Renvoie le message d'erreur éventuel. */
  const mutate = useCallback(
    async (url: string, method: 'POST' | 'PATCH' | 'DELETE', body?: unknown): Promise<string | null> => {
      try {
        await api(url, { method, body: body === undefined ? undefined : JSON.stringify(body) })
        await load()
        return null
      } catch (err) {
        await load()
        return err instanceof Error ? err.message : 'Erreur'
      }
    },
    [load]
  )

  return { data, error, loading, syncedAt, reload: load, mutate }
}
