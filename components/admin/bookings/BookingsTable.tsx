import { Booking } from "@/types"
import { getStatusColor, getStatusLabel, formatDate, formatPrice } from "@/lib/utils/bookingUtils"

interface BookingsTableProps {
  bookings: Booking[]
}

export function BookingsTable({ bookings }: BookingsTableProps) {
  if (bookings.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-surface shadow-sm p-4 sm:p-6">
        <div className="text-center text-ink/60 font-montserrat py-8">
          Aucune réservation
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-line bg-surface shadow-sm p-4 sm:p-6">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-tint/20">
              <th className="text-left text-ink font-montserrat font-semibold py-3 px-4">Véhicule</th>
              <th className="text-left text-ink font-montserrat font-semibold py-3 px-4">Client</th>
              <th className="text-left text-ink font-montserrat font-semibold py-3 px-4">Période</th>
              <th className="text-left text-ink font-montserrat font-semibold py-3 px-4">Prix total</th>
              <th className="text-left text-ink font-montserrat font-semibold py-3 px-4">Statut</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <BookingRow key={booking.id} booking={booking} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function BookingRow({ booking }: { booking: Booking }) {
  return (
    <tr className="border-b border-tint/10 hover:bg-tint/5">
      <td className="py-3 px-4">
        <div className="text-ink font-montserrat">
          <div className="font-semibold">{booking.vehicle.brand}</div>
          <div className="text-sm text-ink/80">{booking.vehicle.model}</div>
        </div>
      </td>
      <td className="py-3 px-4">
        <div className="text-ink font-montserrat text-sm">
          {booking.guestFirstName && booking.guestLastName ? (
            <>
              <div>{booking.guestFirstName} {booking.guestLastName}</div>
              <div className="text-ink/60">{booking.guestEmail}</div>
              {booking.guestPhone && (
                <div className="text-ink/60">{booking.guestPhone}</div>
              )}
            </>
          ) : (
            <div className="text-ink/60">Invité</div>
          )}
        </div>
      </td>
      <td className="py-3 px-4">
        <div className="text-ink font-montserrat text-sm">
          <div>{formatDate(booking.startDate)}</div>
          <div className="text-ink/60">au {formatDate(booking.endDate)}</div>
          {booking.pickupLocation && (
            <div className="text-ink/60 text-xs mt-1">📍 {booking.pickupLocation}</div>
          )}
        </div>
      </td>
      <td className="py-3 px-4 text-ink font-montserrat font-semibold">
        {formatPrice(booking.totalPrice)}
      </td>
      <td className="py-3 px-4">
        <span className={`px-2 py-1 rounded text-xs font-montserrat ${getStatusColor(booking.status)}`}>
          {getStatusLabel(booking.status)}
        </span>
      </td>
    </tr>
  )
}

