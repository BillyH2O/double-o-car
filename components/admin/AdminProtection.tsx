"use client"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { useAdminAuth } from "@/hooks/useAdminAuth"
import Loader from "@/components/ui/Loader"
import { AdminShell } from "./shell/AdminShell"

export function AdminProtection({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null)
  const router = useRouter()
  const pathname = usePathname()
  const { checkAuth } = useAdminAuth()
  const isLogin = pathname?.includes("/admin/login")

  useEffect(() => {
    // Ne pas vérifier l'authentification sur la page de login
    if (isLogin) return

    const verifyAuth = async () => {
      const authenticated = await checkAuth()
      setIsAuthenticated(authenticated)
      if (!authenticated) router.push("/admin/login")
    }

    verifyAuth()
  }, [router, isLogin, checkAuth])

  // Ne pas protéger la page de login
  if (isLogin) return <>{children}</>

  if (isAuthenticated === null) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Loader />
      </div>
    )
  }

  if (!isAuthenticated) return null

  return <AdminShell>{children}</AdminShell>
}
