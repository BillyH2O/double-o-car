"use client"

/** Largeur maximale stockée : assez pour un affichage plein écran, sans envoyer les 6000 px d'un téléphone. */
const MAX_SIDE = 1920
const QUALITY = 0.82

function canvasToBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY))
}

/**
 * Réduit et compresse la photo dans le navigateur (WebP, ou JPEG si le navigateur ne sait pas
 * produire du WebP). Une photo de téléphone de 5 Mo devient ~200-400 Ko : envoi rapide, site rapide.
 */
export async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/svg+xml') return file

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    return file // format illisible par le navigateur (ex. HEIC) : le serveur répondra clairement
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) return file
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  let blob = await canvasToBlob(canvas, 'image/webp')
  if (!blob || blob.type !== 'image/webp') blob = await canvasToBlob(canvas, 'image/jpeg')
  if (!blob) return file
  // Une photo déjà légère et petite peut grossir au réencodage : on garde la plus légère
  if (blob.size >= file.size && scale === 1 && ['image/jpeg', 'image/webp', 'image/png'].includes(file.type)) return file

  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg'
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + `.${ext}`, { type: blob.type })
}

/** Compresse puis envoie la photo ; renvoie son URL publique. */
export async function uploadVehicleImage(file: File): Promise<string> {
  const compressed = await compressImage(file)
  const body = new FormData()
  body.append('file', compressed)
  const res = await fetch('/api/admin/uploads', { method: 'POST', body })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.url) {
    throw new Error(data.error || `Envoi impossible (${res.status})`)
  }
  return data.url as string
}
