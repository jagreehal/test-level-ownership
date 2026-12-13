import { z } from 'zod'
import type { Booking } from '../lib/bookings'

/**
 * The bookings boundary, mirrored on the client.
 *
 * `fetch` is injected exactly like `getWeather` in src/tools/weather-tool.ts, so
 * the INTEGRATION tier can drive the real parse-and-map code path against an
 * MSW-mocked transport. The schema is the contract: the real-handler tests parse
 * live server responses through it, and the anti-drift test keeps the fixture on it.
 */

export const BookingWire = z.object({
  id: z.string(),
  reference: z.string(),
  travellerName: z.string(),
  travellerId: z.string(),
  agencyId: z.string(),
  origin: z.string(),
  destination: z.string(),
  status: z.enum(['draft', 'confirmed', 'cancelled']),
  costGbp: z.number(),
  createdAt: z.string(),
})

export const BookingsResponse = z.object({
  viewer: z.object({
    id: z.string(),
    role: z.enum(['traveller', 'agent', 'admin']),
    agencyId: z.string().nullable(),
  }),
  bookings: z.array(BookingWire),
})

export type BookingsResponse = z.infer<typeof BookingsResponse>

interface FetchBookingsOptions {
  fetch?: typeof globalThis.fetch
  baseUrl?: string
}

/**
 * Loads the bookings the given viewer is allowed to see.
 *
 * Note what is NOT here: no search, no sort, no pagination. Those are pure
 * functions over the returned rows (src/lib/bookings.ts) and are owned by the
 * unit tier. They run client-side because at demo scale that keeps search
 * instant; moved to the server they would stay pure and unit-testable.
 */
export async function fetchBookings(
  viewerId: string,
  { fetch = globalThis.fetch, baseUrl = '' }: FetchBookingsOptions = {},
): Promise<BookingsResponse> {
  const response = await fetch(`${baseUrl}/api/bookings`, {
    headers: { 'x-viewer-id': viewerId },
  })

  if (response.status === 401) {
    throw new Error('Unknown viewer — cannot load bookings')
  }
  if (!response.ok) {
    throw new Error(`Bookings request failed with ${response.status}`)
  }

  return BookingsResponse.parse(await response.json())
}

export type { Booking }
