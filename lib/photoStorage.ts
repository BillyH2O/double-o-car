import { ListObjectsV2Command, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

/**
 * Stockage des photos de véhicules : Neon Object Storage (compatible S3), bucket en lecture publique.
 * Les variables ne s'appellent pas AWS_* : Vercel réserve ces noms pour son propre usage.
 */
const BUCKET = 'vehicle-photos'
const PREFIX = 'vehicles/'

function config() {
  const endpoint = process.env.NEON_STORAGE_ENDPOINT?.replace(/\/+$/, '')
  const accessKeyId = process.env.NEON_STORAGE_ACCESS_KEY_ID
  const secretAccessKey = process.env.NEON_STORAGE_SECRET_ACCESS_KEY
  if (!endpoint || !accessKeyId || !secretAccessKey) return null
  return { endpoint, accessKeyId, secretAccessKey }
}

function connect() {
  const c = config()
  if (!c) throw new Error('Stockage Neon non configuré')
  const client = new S3Client({
    endpoint: c.endpoint,
    region: process.env.NEON_STORAGE_REGION || 'eu-central-1',
    forcePathStyle: true, // obligatoire chez Neon
    credentials: { accessKeyId: c.accessKeyId, secretAccessKey: c.secretAccessKey },
  })
  return { client, publicUrl: (key: string) => `${c.endpoint}/${BUCKET}/${key}` }
}

export function storageConfigured(): boolean {
  return config() !== null
}

/** Envoie une photo et renvoie son URL publique. Le nom de fichier doit être unique. */
export async function uploadPhoto(filename: string, file: File): Promise<string> {
  const { client, publicUrl } = connect()
  const key = `${PREFIX}${filename}`
  await client.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: Buffer.from(await file.arrayBuffer()),
      ContentType: file.type,
      CacheControl: 'public, max-age=31536000, immutable', // fichier jamais réécrit : cache long
    })
  )
  return publicUrl(key)
}

/** URL de toutes les photos déjà envoyées. */
export async function listPhotos(): Promise<string[]> {
  const { client, publicUrl } = connect()
  const urls: string[] = []
  let token: string | undefined
  do {
    const page = await client.send(
      new ListObjectsV2Command({ Bucket: BUCKET, Prefix: PREFIX, ContinuationToken: token })
    )
    for (const object of page.Contents ?? []) if (object.Key) urls.push(publicUrl(object.Key))
    token = page.IsTruncated ? page.NextContinuationToken : undefined
  } while (token)
  return urls
}
