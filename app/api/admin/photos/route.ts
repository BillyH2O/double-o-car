import { NextResponse } from 'next/server'
import { list } from '@vercel/blob'
import { prisma } from '@/lib/prisma'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Photos de voitures livrées avec le site (dossier public). */
const BUILT_IN = ['/renault.png', '/renault-2.png', '/renault-3.png', '/dacia-2.png', '/dacia-3.png']

interface Photo {
  url: string
  /** Véhicules qui utilisent déjà cette photo */
  usedBy: string[]
}

/**
 * GET /api/admin/photos
 * Toutes les photos déjà disponibles : celles des véhicules (base de données), celles envoyées
 * dans Vercel Blob (même non utilisées) et celles livrées avec le site. Protégée par le middleware admin.
 */
export async function GET() {
  try {
    const photos = new Map<string, Photo>()
    const add = (url: string | null | undefined, label?: string) => {
      const u = url?.trim()
      if (!u) return
      const p = photos.get(u) ?? { url: u, usedBy: [] }
      if (label && !p.usedBy.includes(label)) p.usedBy.push(label)
      photos.set(u, p)
    }

    const vehicles = await prisma.vehicle.findMany({
      select: { brand: true, model: true, image: true, images: true },
      orderBy: [{ brand: 'asc' }, { model: 'asc' }],
    })
    for (const v of vehicles) {
      const label = `${v.brand} ${v.model}`
      add(v.image, label)
      for (const img of v.images) add(img, label)
    }

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      try {
        let cursor: string | undefined
        do {
          const page = await list({ prefix: 'vehicles/', cursor, limit: 1000 })
          for (const b of page.blobs) add(b.url)
          cursor = page.hasMore ? page.cursor : undefined
        } while (cursor)
      } catch (err) {
        console.error('[photos] liste Blob indisponible', err)
      }
    }

    for (const url of BUILT_IN) add(url)

    return NextResponse.json({ photos: [...photos.values()] })
  } catch (error) {
    console.error('[photos] erreur', error)
    return NextResponse.json({ error: 'Impossible de charger les photos' }, { status: 500 })
  }
}
