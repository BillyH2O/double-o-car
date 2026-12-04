import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { fleetError, optionalText, requireAdmin } from '@/lib/fleet/server'
import { findPlateOwner, normalizePlate, plateTakenMessage } from '@/lib/vehiclePlate'

/** PATCH /api/admin/fleet/vehicles/:id — fiche flotte : immatriculation, catégorie, agence, mise hors service. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin()
  if (denied) return denied

  try {
    const { id } = await params
    const body = await request.json()
    const plate = body.licensePlate === undefined ? undefined : normalizePlate(optionalText(body.licensePlate))
    if (plate) {
      const owner = await findPlateOwner(plate, id)
      if (owner) return NextResponse.json({ error: plateTakenMessage(owner) }, { status: 409 })
    }
    const vehicle = await prisma.vehicle.update({
      where: { id },
      data: {
        ...(plate !== undefined && { licensePlate: plate }),
        ...(body.category !== undefined && { category: optionalText(body.category) ?? null }),
        ...(body.agency !== undefined && { agency: optionalText(body.agency) ?? null }),
        ...(typeof body.isAvailable === 'boolean' && { isAvailable: body.isAvailable }),
      },
      select: { id: true, licensePlate: true, category: true, agency: true, isAvailable: true },
    })
    return NextResponse.json(vehicle)
  } catch (err) {
    return fleetError(err, 'PATCH vehicle')
  }
}
