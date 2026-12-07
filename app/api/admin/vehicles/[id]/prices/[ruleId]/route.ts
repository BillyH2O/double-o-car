import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/fleet/server'

/** DELETE /api/admin/vehicles/:id/prices/:ruleId — retire une période à prix spécial. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string; ruleId: string }> }) {
  const denied = await requireAdmin()
  if (denied) return denied
  const { id, ruleId } = await params
  const { count } = await prisma.vehiclePriceRule.deleteMany({ where: { id: ruleId, vehicleId: id } })
  if (!count) return NextResponse.json({ error: 'Période introuvable' }, { status: 404 })
  return NextResponse.json({ ok: true })
}
