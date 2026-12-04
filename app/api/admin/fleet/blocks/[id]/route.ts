import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { assertVehicleFree, lockVehicle } from '@/lib/fleet/availability'
import { fleetError, optionalText, parseDate, requireAdmin } from '@/lib/fleet/server'

/** PATCH /api/admin/fleet/blocks/:id — modifier ou raccourcir une immobilisation. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin()
  if (denied) return denied

  try {
    const { id } = await params
    const body = await request.json()
    const block = await prisma.$transaction(async (tx) => {
      const current = await tx.vehicleAvailability.findUniqueOrThrow({ where: { id } })
      await lockVehicle(tx, current.vehicleId)
      const start = body.startDate ? parseDate(body.startDate, 'La date de début') : current.startDate
      const end = body.endDate ? parseDate(body.endDate, 'La date de fin') : current.endDate
      await assertVehicleFree(tx, { vehicleId: current.vehicleId, start, end, excludeBlockId: id })
      const reason = optionalText(body.reason)
      return tx.vehicleAvailability.update({
        where: { id },
        data: { startDate: start, endDate: end, ...(reason !== undefined && { reason }) },
      })
    })
    return NextResponse.json(block)
  } catch (err) {
    return fleetError(err, 'PATCH block')
  }
}

/** DELETE /api/admin/fleet/blocks/:id — remettre le véhicule en service. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin()
  if (denied) return denied

  try {
    const { id } = await params
    await prisma.vehicleAvailability.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (err) {
    return fleetError(err, 'DELETE block')
  }
}
