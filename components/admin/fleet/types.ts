import type { FleetBooking } from '@/lib/fleet/server'
import type { FleetTone, VehicleNowState } from '@/lib/fleet/status'

export type { FleetBooking }

export interface FleetVehicle {
  id: string
  brand: string
  model: string
  year: number
  image: string
  licensePlate: string | null
  category: string | null
  agency: string | null
  isAvailable: boolean
  pricePerDay: number
  fuelType: string
  transmission: string
  state: VehicleNowState
}

export interface FleetBlock {
  id: string
  vehicleId: string
  startDate: string
  endDate: string
  reason: string | null
  isFormalBooking: boolean
}

export interface FleetKpis {
  total: number
  available: number
  rented: number
  upcoming: number
  blocked: number
  late: number
  departuresToday: number
  departuresDone: number
  returnsToday: number
  returnsDone: number
  pendingConfirmation: number
  todayDepartureIds: string[]
  todayReturnIds: string[]
}

export interface FleetData {
  now: string
  range: { from: string; to: string }
  vehicles: FleetVehicle[]
  bookings: FleetBooking[]
  blocks: FleetBlock[]
  kpis: FleetKpis
  options: { categories: string[]; agencies: string[] }
}

export type ViewMode = 'day' | 'week' | 'month'

export interface FleetFilters {
  vehicle: string
  customer: string
  category: string
  agency: string
  status: FleetTone | ''
}

/** Ce qui est ouvert dans le panneau latéral. */
export type Selection =
  | { kind: 'booking'; id: string }
  | { kind: 'block'; id: string }
  | { kind: 'vehicle'; id: string }
  | { kind: 'today' }
  | { kind: 'new-booking'; vehicleId?: string; start?: Date; end?: Date }
  | { kind: 'edit-booking'; id: string }
  | { kind: 'new-block'; vehicleId: string; start?: Date }
  | null
