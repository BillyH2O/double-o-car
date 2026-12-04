"use client"

import Loader from "@/components/ui/Loader"
import { useBookings } from "@/hooks/useBookings"
import { AdminBookingsHeader } from "@/components/admin/bookings/AdminBookingsHeader"
import { BookingsTable } from "@/components/admin/bookings/BookingsTable"

export default function AdminBookingsPage() {
  const { bookings, loading, error } = useBookings()

  return (
    <div className="mx-auto max-w-6xl">
      <AdminBookingsHeader />

      {loading && (
        <div className="py-12 text-center">
          <Loader />
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-red-500/40 bg-red-500/10 p-4">
          <p className="text-sm text-red-300">{error}</p>
        </div>
      )}

      {!loading && !error && <BookingsTable bookings={bookings} />}
    </div>
  )
}
