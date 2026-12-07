"use client"

import { useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Lock } from "lucide-react"
import { useAdminAuth } from "@/hooks/useAdminAuth"

export default function AdminLoginPage() {
  const [password, setPassword] = useState("")
  const router = useRouter()
  const { login, loading, error, setError } = useAdminAuth()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const success = await login(password)
    if (success) {
      router.push("/admin")
      router.refresh()
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image src="/logo.png" alt="Double-O Car" width={567} height={321} sizes="128px" className="admin-logo-dark mb-5 h-14 w-auto max-w-none" />
          <Image src="/logo-light.png" alt="Double-O Car" width={567} height={321} sizes="128px" className="admin-logo-light mb-5 h-14 w-auto max-w-none" />
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Connexion à l&apos;administration</h1>
          <p className="mt-1.5 text-sm text-muted-ink">Entrez le mot de passe pour accéder au panel.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-sm">
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-ink">
              Mot de passe
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-ink" />
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-line bg-app py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-muted-ink/70 focus:border-accent-admin focus:outline-none focus:ring-2 focus:ring-accent-admin/30"
                placeholder="••••••••"
                required
                autoFocus
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2.5">
              <p className="text-sm text-red-300">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#003CF0] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1f55ff] disabled:opacity-50"
          >
            {loading ? "Connexion…" : "Se connecter"}
          </button>
        </form>
      </div>
    </div>
  )
}
