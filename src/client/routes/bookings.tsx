import { createFileRoute, Outlet } from '@tanstack/react-router'
import { z } from 'zod'

/**
 * Layout route for the bookings surfaces.
 *
 * It exists to declare `q` once. Search params are inherited by children, so
 * `/bookings` and `/bookings/$bookingId` both see `{ viewer, q }` — `viewer` from
 * the root route, `q` from here — and navigating between them keeps both.
 *
 * `q` lives in the URL rather than component state on purpose: a filtered list is
 * a thing users bookmark, share, and reload into. That also makes it assertable
 * from an executable story without reaching into React internals.
 */
const bookingsSearchSchema = z.object({
  q: z.string().default('').catch(''),
})

export const Route = createFileRoute('/bookings')({
  validateSearch: bookingsSearchSchema,
  component: Outlet,
})
