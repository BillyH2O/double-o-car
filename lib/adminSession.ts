/**
 * Session administrateur signée.
 *
 * Le cookie contient une date d'expiration et une signature HMAC-SHA256 calculée avec une clé
 * secrète connue du serveur seul : il ne peut pas être fabriqué ni prolongé à la main.
 * Web Crypto uniquement, pour fonctionner aussi bien dans le middleware que dans les routes.
 *
 * Clé : ADMIN_SESSION_SECRET (recommandé), sinon dérivée de ADMIN_PASSWORD.
 * Changer l'une ou l'autre déconnecte toutes les sessions ouvertes.
 */

export const ADMIN_COOKIE = 'admin-session'
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 jours, en secondes

const encoder = new TextEncoder()

function secret(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD
  return s ? `double-o-car-admin:${s}` : null
}

async function hmac(value: string, key: string): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey('raw', encoder.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(value))
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Comparaison en temps constant (pas d'indice sur la longueur du préfixe correct). */
export function safeEqual(a: string, b: string): boolean {
  const ab = encoder.encode(a)
  const bb = encoder.encode(b)
  let diff = ab.length ^ bb.length
  for (let i = 0; i < Math.max(ab.length, bb.length); i++) diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0)
  return diff === 0
}

export async function createAdminSession(): Promise<string> {
  const key = secret()
  if (!key) throw new Error('ADMIN_PASSWORD manquant')
  const exp = String(Math.floor(Date.now() / 1000) + ADMIN_SESSION_MAX_AGE)
  return `${exp}.${await hmac(`admin.${exp}`, key)}`
}

export async function verifyAdminSession(token: string | undefined | null): Promise<boolean> {
  const key = secret()
  if (!key || !token) return false
  const [exp, sig] = token.split('.')
  if (!exp || !sig || !/^\d+$/.test(exp)) return false
  if (Number(exp) * 1000 < Date.now()) return false
  return safeEqual(sig, await hmac(`admin.${exp}`, key))
}

/** Vérifie le mot de passe saisi, en temps constant. */
export function checkAdminPassword(input: unknown): boolean {
  const expected = process.env.ADMIN_PASSWORD
  if (!expected || typeof input !== 'string') return false
  return safeEqual(input, expected)
}
