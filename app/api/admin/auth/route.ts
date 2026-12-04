import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_MAX_AGE,
  checkAdminPassword,
  createAdminSession,
  verifyAdminSession,
} from "@/lib/adminSession"

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
}

// POST - Connexion : vérifie le mot de passe et pose un cookie de session signé
export async function POST(request: Request) {
  try {
    if (!process.env.ADMIN_PASSWORD) {
      return NextResponse.json(
        { success: false, error: "Configuration admin manquante" },
        { status: 500 }
      )
    }

    const { password } = await request.json().catch(() => ({ password: null }))

    if (!checkAdminPassword(password)) {
      // Ralentit les essais de mot de passe en série
      await new Promise((resolve) => setTimeout(resolve, 800))
      return NextResponse.json(
        { success: false, error: "Mot de passe incorrect" },
        { status: 401 }
      )
    }

    const cookieStore = await cookies()
    cookieStore.set(ADMIN_COOKIE, await createAdminSession(), {
      ...cookieOptions,
      maxAge: ADMIN_SESSION_MAX_AGE,
    })
    // Ancien cookie non signé : plus reconnu nulle part, on le retire
    cookieStore.delete("admin-auth")

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json(
      { success: false, error: "Erreur serveur" },
      { status: 500 }
    )
  }
}

// GET - Vérifie la session
export async function GET() {
  const cookieStore = await cookies()
  if (await verifyAdminSession(cookieStore.get(ADMIN_COOKIE)?.value)) {
    return NextResponse.json({ authenticated: true })
  }
  return NextResponse.json({ authenticated: false }, { status: 401 })
}

// DELETE - Déconnexion
export async function DELETE() {
  const cookieStore = await cookies()
  cookieStore.delete(ADMIN_COOKIE)
  cookieStore.delete("admin-auth")
  return NextResponse.json({ success: true })
}
