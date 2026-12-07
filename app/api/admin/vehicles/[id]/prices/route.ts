import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/fleet/server'

const serialize = (r: { id: string; vehicleId: string; startDate: Date; endDate: Date; pricePerDay: unknown; label: string | null }) => ({
  id: r.id,
  vehicleId: r.vehicleId,
  startDate: r.startDate.toISOString().slice(0, 10),
  endDate: r.endDate.toISOString().slice(0, 10),
  pricePerDay: Number(r.pricePerDay),
  label: r.label,
})

/** GET /api/admin/vehicles/:id/prices — périodes à prix spécial du véhicule. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin()
  if (denied) return denied
  const { id } = await params
  const rules = await prisma.vehiclePriceRule.findMany({ where: { vehicleId: id }, orderBy: { startDate: 'asc' } })
  return NextResponse.json(rules.map(serialize))
}

/**
 * POST /api/admin/vehicles/:id/prices — nouveau prix par jour sur une période.
 * Corps : { startDate: 'AAAA-MM-JJ', endDate: 'AAAA-MM-JJ', pricePerDay, label?, allVehicles? }
 * allVehicles : applique la même période à tout le parc.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin()
  if (denied) return denied
  const { id } = await params
  const body = await request.json().catch(() => ({}))

  const isDay = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
  if (!isDay(body.startDate) || !isDay(body.endDate)) {
    return NextResponse.json({ error: 'Choisissez une date de début et de fin' }, { status: 400 })
  }
  if (body.endDate < body.startDate) {
    return NextResponse.json({ error: 'La date de fin doit suivre la date de début' }, { status: 400 })
  }
  const price = Number(String(body.pricePerDay ?? '').replace(',', '.'))
  if (!Number.isFinite(price) || price <= 0) {
    return NextResponse.json({ error: 'Indiquez un prix par jour valide' }, { status: 400 })
  }
  const label = typeof body.label === 'string' && body.label.trim() ? body.label.trim().slice(0, 80) : null

  const vehicleIds = body.allVehicles
    ? (await prisma.vehicle.findMany({ select: { id: true } })).map((v) => v.id)
    : [id]

  await prisma.vehiclePriceRule.createMany({
    data: vehicleIds.map((vehicleId) => ({
      vehicleId,
      startDate: new Date(`${body.startDate}T00:00:00Z`),
      endDate: new Date(`${body.endDate}T00:00:00Z`),
      pricePerDay: price,
      label,
    })),
  })

  const rules = await prisma.vehiclePriceRule.findMany({ where: { vehicleId: id }, orderBy: { startDate: 'asc' } })
  return NextResponse.json(rules.map(serialize), { status: 201 })
}
