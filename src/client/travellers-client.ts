import { z } from 'zod'
import type { Traveller } from '../lib/travellers'

/**
 * The travellers boundary, mirrored on the client — same shape as bookings-client.
 */

export const TravellerWire = z.object({
  id: z.string(),
  name: z.string(),
  agencyId: z.string(),
  bookingCount: z.number(),
})

export const TravellersResponse = z.object({
  viewer: z.object({
    id: z.string(),
    role: z.enum(['traveller', 'agent', 'admin']),
    agencyId: z.string().nullable(),
  }),
  travellers: z.array(TravellerWire),
})

export type TravellersResponse = z.infer<typeof TravellersResponse>

interface FetchTravellersOptions {
  fetch?: typeof globalThis.fetch
  baseUrl?: string
}

export async function fetchTravellers(
  viewerId: string,
  { fetch = globalThis.fetch, baseUrl = '' }: FetchTravellersOptions = {},
): Promise<TravellersResponse> {
  const response = await fetch(`${baseUrl}/api/travellers`, {
    headers: { 'x-viewer-id': viewerId },
  })

  if (response.status === 401) {
    throw new Error('Unknown viewer — cannot load travellers')
  }
  if (!response.ok) {
    throw new Error(`Travellers request failed with ${response.status}`)
  }

  return TravellersResponse.parse(await response.json())
}

export type { Traveller }
