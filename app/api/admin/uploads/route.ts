import { NextResponse } from 'next/server'
import { put } from '@vercel/blob'
import { randomBytes } from 'crypto'
import { mkdir, writeFile } from 'fs/promises'
import path from 'path'

export const runtime = 'nodejs'

/** Les photos sont compressées dans le navigateur avant l'envoi : 4 Mo laisse une marge sous la limite Vercel (4,5 Mo). */
const MAX_BYTES = 4 * 1024 * 1024
const ALLOWED = new Map([
  ['image/webp', 'webp'],
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/avif', 'avif'],
])

function blobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || (process.env.BLOB_STORE_ID && process.env.VERCEL_OIDC_TOKEN))
}

function baseName(name: string): string {
  const base = name
    .replace(/\.[^.]+$/, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50)
  return base || 'photo'
}

/**
 * POST /api/admin/uploads  (multipart, champ "file")
 * Envoie une photo de véhicule dans Vercel Blob et renvoie son URL publique.
 * Protégée par le middleware admin, comme toutes les routes /api/admin.
 *
 * En développement sans BLOB_READ_WRITE_TOKEN, la photo est écrite dans public/uploads
 * pour pouvoir tester le formulaire hors ligne ; en production, le stockage est obligatoire.
 */
export async function POST(request: Request) {
  try {
    const form = await request.formData().catch(() => null)
    const file = form?.get('file')
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Aucune photo reçue' }, { status: 400 })
    }
    const ext = ALLOWED.get(file.type)
    if (!ext) {
      return NextResponse.json({ error: 'Format non pris en charge (JPEG, PNG, WebP ou AVIF)' }, { status: 415 })
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'Photo trop lourde (4 Mo maximum)' }, { status: 413 })
    }

    const pathname = `vehicles/${baseName(file.name)}.${ext}`

    if (blobConfigured()) {
      const blob = await put(pathname, file, {
        access: 'public',
        addRandomSuffix: true,
        contentType: file.type,
        cacheControlMaxAge: 60 * 60 * 24 * 365, // fichier jamais réécrit (nom unique) : cache long
      })
      return NextResponse.json({ url: blob.url }, { status: 201 })
    }

    if (process.env.NODE_ENV === 'production') {
      console.error('[uploads] BLOB_READ_WRITE_TOKEN manquant : aucun stockage configuré')
      return NextResponse.json(
        { error: "Le stockage des photos n'est pas configuré (Vercel Blob)." },
        { status: 503 }
      )
    }

    // Développement local : copie dans public/uploads (ignoré par git)
    const local = `uploads/${pathname.replace(/\.(\w+)$/, `-${randomBytes(4).toString('hex')}.$1`)}`
    const target = path.join(process.cwd(), 'public', local)
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, Buffer.from(await file.arrayBuffer()))
    return NextResponse.json({ url: `/${local}`, local: true }, { status: 201 })
  } catch (error) {
    console.error('[uploads] erreur', error)
    return NextResponse.json({ error: "Erreur lors de l'envoi de la photo" }, { status: 500 })
  }
}
