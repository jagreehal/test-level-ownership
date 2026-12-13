import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'
import { fetchBookings } from '../bookings-client'

/**
 * A booking's detail page. Deliberately thin — it exists so the index has
 * somewhere real to navigate to.
 *
 * The behaviour worth proving at the journey level is that this route **fails
 * closed**: the loader re-fetches under the viewer's own scope and throws
 * `notFound()` when the id is not in it. Deep-linking a booking belonging to
 * another agency must not render just because the id is valid, or because an
 * admin session had the row in memory a moment ago.
 */
export const Route = createFileRoute('/bookings/$bookingId')({
  loaderDeps: ({ search: { viewer } }) => ({ viewer }),
  loader: async ({ params: { bookingId }, deps: { viewer } }) => {
    const { bookings } = await fetchBookings(viewer)
    const booking = bookings.find((candidate) => candidate.id === bookingId)
    if (!booking) throw notFound()
    return booking
  },
  component: BookingDetail,
  notFoundComponent: () => (
    <div className="flex flex-col items-start gap-3" data-testid="booking-not-found">
      <h1 className="text-xl font-semibold">Booking not available</h1>
      <p className="text-muted-foreground text-sm">
        It may not exist, or it may belong to another agency.
      </p>
      <BackLink />
    </div>
  ),
})

function BackLink() {
  return (
    <Link
      to="/bookings"
      search={(prev) => prev}
      className="text-muted-foreground text-sm underline"
    >
      Back to bookings
    </Link>
  )
}

function BookingDetail() {
  const booking = Route.useLoaderData()

  return (
    <article className="flex flex-col gap-4" data-testid="booking-detail">
      <BackLink />
      <h1 className="text-2xl font-semibold tracking-tight">{booking.reference}</h1>
      <Badge className="w-fit">{booking.status}</Badge>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-muted-foreground">Traveller</dt>
        <dd>{booking.travellerName}</dd>
        <dt className="text-muted-foreground">Route</dt>
        <dd>
          {booking.origin} → {booking.destination}
        </dd>
        <dt className="text-muted-foreground">Cost</dt>
        <dd>£{booking.costGbp}</dd>
        <dt className="text-muted-foreground">Agency</dt>
        <dd>{booking.agencyId}</dd>
      </dl>
    </article>
  )
}
