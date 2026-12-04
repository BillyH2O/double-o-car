/**
 * Import des locations exportées de TEORI (PDF « Liste des locations ») vers la table bookings.
 *
 *   node prisma/import-teori.mjs prisma/data/teori-2026.json   → contrôle + écrit le SQL dans prisma/data/teori-2026.sql
 *
 * Ligne : [contrat, plaque, client, "JJ/MM/AAAA HH:MM" départ, retour, restant dû TTC, note?]
 * - heures = heure de Marrakech (Africa/Casablanca, y compris le changement d'heure du ramadan) ;
 * - statut : terminée (COMPLETED) / en cours (ACTIVE) / à venir (CONFIRMED) selon la date du jour ;
 * - montant : total = restant dû, rien d'encaissé (comme dans TEORI) ;
 * - idempotent : un contrat déjà présent (contractNumber unique) n'est ni dupliqué ni modifié.
 */
import { readFileSync, writeFileSync } from 'fs'

const file = process.argv[2] ?? 'prisma/data/teori-2026.json'
const rows = JSON.parse(readFileSync(file, 'utf-8'))
const now = Date.now()

const fmt = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Africa/Casablanca', hourCycle: 'h23',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
})
/** Heure murale de Marrakech → instant UTC. */
function casablanca(s) {
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/)
  if (!m) throw new Error(`Date illisible : ${s}`)
  const [, d, mo, y, h, mi] = m.map(Number)
  const wall = Date.UTC(y, mo - 1, d, h, mi)
  let t = wall
  for (let i = 0; i < 2; i++) {
    const p = Object.fromEntries(fmt.formatToParts(new Date(t)).map((x) => [x.type, x.value]))
    const shown = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute)
    t += wall - shown
  }
  return new Date(t)
}

const q = (v) => (v == null ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`)
const seen = new Set()
const problems = []
const items = rows.map(([contract, plate, client, start, end, amount, note]) => {
  const s = casablanca(start), e = casablanca(end)
  if (!(s < e)) problems.push(`${contract} : retour avant départ`)
  if (seen.has(contract)) problems.push(`${contract} : contrat en double dans le fichier`)
  seen.add(contract)
  const status = e.getTime() <= now ? 'COMPLETED' : s.getTime() <= now ? 'ACTIVE' : 'CONFIRMED'
  return { contract, plate, client, s, e, amount, note, status }
})

// Chevauchements dans l'export lui-même (même voiture, mêmes heures)
const byPlate = {}
for (const it of items) (byPlate[it.plate] ??= []).push(it)
const overlaps = []
for (const [plate, list] of Object.entries(byPlate)) {
  list.sort((a, b) => a.s - b.s)
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length && list[j].s < list[i].e; j++)
      overlaps.push(`${plate} : ${list[i].contract} (${list[i].client}) ↔ ${list[j].contract} (${list[j].client})`)
}

const values = items.map((it) => {
  const notes = `Import TEORI — montant = restant dû TTC du ${'04/12/2026'}${it.note ? ` — ${it.note}` : ''}`
  const pickup = it.status === 'CONFIRMED' ? 'NULL' : q(it.s.toISOString())
  const ret = it.status === 'COMPLETED' ? q(it.e.toISOString()) : 'NULL'
  return `(${q(it.contract)}, ${q(it.plate)}, ${q(it.client)}, ${q(it.s.toISOString())}, ${q(it.e.toISOString())}, ${Number(it.amount).toFixed(2)}, ${q(it.status)}, ${pickup}, ${ret}, ${q(notes)})`
})

const sql = `INSERT INTO bookings (id, "vehicleId", "guestLastName", "startDate", "endDate", "totalPrice", "amountPaid", status, "actualPickupAt", "actualReturnAt", "contractNumber", "depositStatus", notes, "pickupLocation", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, v.id, d.client, d.s::timestamptz, d.e::timestamptz, d.amount, 0, d.status::"BookingStatus", d.pickup::timestamptz, d.ret::timestamptz, d.contract, 'NONE'::"DepositStatus", d.notes, 'Agence', now(), now()
FROM (VALUES
${values.join(',\n')}
) AS d(contract, plate, client, s, e, amount, status, pickup, ret, notes)
JOIN vehicles v ON upper(regexp_replace(v."licensePlate", '[^A-Za-z0-9]', '', 'g')) = upper(regexp_replace(d.plate, '[^A-Za-z0-9]', '', 'g'))
ON CONFLICT ("contractNumber") DO NOTHING
RETURNING "contractNumber";
`
const out = file.replace(/\.json$/, '.sql')
writeFileSync(out, sql)

const count = (st) => items.filter((i) => i.status === st).length
console.log(`${items.length} locations · ${count('COMPLETED')} terminées · ${count('ACTIVE')} en cours · ${count('CONFIRMED')} à venir`)
console.log(`Total restant dû : ${items.reduce((a, i) => a + i.amount, 0).toLocaleString('fr-FR')} €`)
console.log(`Plaques : ${Object.entries(byPlate).map(([p, l]) => `${p} (${l.length})`).join(', ')}`)
console.log(problems.length ? `PROBLÈMES :\n  ${problems.join('\n  ')}` : 'Aucune erreur de données.')
console.log(overlaps.length ? `Chevauchements dans l'export (${overlaps.length}) :\n  ${overlaps.join('\n  ')}` : 'Aucun chevauchement.')
console.log(`SQL écrit : ${out}`)
