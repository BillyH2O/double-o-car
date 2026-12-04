/**
 * Rattache les immatriculations du parc aux véhicules du site.
 *
 *   npx tsx prisma/import-fleet.ts            → simulation : affiche ce qui serait fait, n'écrit rien
 *   npx tsx prisma/import-fleet.ts --apply    → applique
 *
 * Liste : prisma/data/fleet.json  ({ plate, brand, model, match })
 *
 * Pour chaque plaque, dans l'ordre :
 *  1. déjà portée par un véhicule du bon modèle → rien à faire ;
 *     portée par un autre modèle → signalé, jamais déplacé automatiquement ;
 *  2. un véhicule du même modèle sans plaque existe → la plaque lui est attribuée ;
 *  3. sinon le modèle existe → une copie du véhicule est créée (prix, photos, description,
 *     traductions repris), avec cette plaque — comme le bouton « Dupliquer » de l'admin ;
 *  4. sinon → signalé : créez d'abord le modèle dans l'admin (prix, photo), puis relancez.
 * Aucun prix ni photo n'est inventé.
 */
import { readFileSync } from 'fs'
import path from 'path'
import { PrismaClient } from '@prisma/client'
import { generateSlug } from '../lib/utils/slug'

interface Entry {
  plate: string
  brand: string
  model: string
  match: string
}

const prisma = new PrismaClient()
const apply = process.argv.includes('--apply')
const key = (plate: string) => plate.toUpperCase().replace(/[^A-Z0-9]/g, '')

async function main() {
  const entries: Entry[] = JSON.parse(readFileSync(path.join(__dirname, 'data', 'fleet.json'), 'utf-8'))
  const vehicles = await prisma.vehicle.findMany({ include: { translations: true }, orderBy: { createdAt: 'asc' } })
  const isModel = (v: (typeof vehicles)[number], e: Entry) =>
    v.brand.toLowerCase() === e.brand.toLowerCase() && v.model.toLowerCase().includes(e.match.toLowerCase())

  const claimed = new Set<string>() // véhicules sans plaque déjà choisis pendant ce passage
  const plan: { e: Entry; action: string; run?: () => Promise<unknown> }[] = []

  for (const e of entries) {
    const plate = e.plate.toUpperCase()
    const holder = vehicles.find((v) => v.licensePlate && key(v.licensePlate) === key(plate))
    if (holder) {
      plan.push({
        e,
        action: isModel(holder, e)
          ? `déjà en place sur ${holder.brand} ${holder.model}`
          : `⚠ CONFLIT : plaque portée par ${holder.brand} ${holder.model} (${holder.id}) — à corriger à la main`,
      })
      continue
    }

    const free = vehicles.find((v) => !v.licensePlate && !claimed.has(v.id) && isModel(v, e))
    if (free) {
      claimed.add(free.id)
      plan.push({
        e,
        action: `attribuée à ${free.brand} ${free.model} existant (${free.slug})`,
        run: () => prisma.vehicle.update({ where: { id: free.id }, data: { licensePlate: plate } }),
      })
      continue
    }

    const template = vehicles.find((v) => isModel(v, e))
    if (template) {
      plan.push({
        e,
        action: `nouveau véhicule, copie de ${template.brand} ${template.model} (${Number(template.pricePerDay)} €/j)`,
        run: async () => {
          const base = generateSlug(template.brand, template.model, template.year, template.transmission, template.fuelType)
          let slug = base
          for (let n = 2; await prisma.vehicle.findUnique({ where: { slug }, select: { id: true } }); n++) slug = `${base}-${n}`
          return prisma.vehicle.create({
            data: {
              slug,
              brand: template.brand,
              brandId: template.brandId,
              model: template.model,
              year: template.year,
              pricePerDay: template.pricePerDay,
              pricePerWeek: template.pricePerWeek,
              pricePerMonth: template.pricePerMonth,
              fuelType: template.fuelType,
              transmission: template.transmission,
              seats: template.seats,
              doors: template.doors,
              image: template.image,
              images: template.images,
              bio: template.bio,
              features: template.features,
              isAvailable: template.isAvailable,
              category: template.category,
              agency: template.agency,
              licensePlate: plate,
              translations: { create: template.translations.map((t) => ({ locale: t.locale, bio: t.bio, features: t.features })) },
            },
          })
        },
      })
      continue
    }

    plan.push({ e, action: `✗ aucun ${e.brand} ${e.model} sur le site : créez-le dans l'admin (prix, photo), puis relancez` })
  }

  console.log(apply ? '\nImport du parc — APPLICATION\n' : '\nImport du parc — simulation (rien n\'est écrit ; ajoutez --apply)\n')
  for (const p of plan) console.log(`  ${p.e.plate.padEnd(12)} ${`${p.e.brand} ${p.e.model}`.padEnd(16)} → ${p.action}`)

  if (apply) {
    for (const p of plan) if (p.run) await p.run()
    console.log(`\n✅ ${plan.filter((p) => p.run).length} modification(s) appliquée(s).`)
  }
  const todo = plan.filter((p) => !p.run && !p.action.startsWith('déjà')).length
  if (todo) console.log(`\n${todo} plaque(s) demandent une action manuelle (voir ⚠ / ✗ ci-dessus).`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
