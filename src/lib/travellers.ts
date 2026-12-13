/**
 * Traveller list domain logic — pure, no DOM, no network. UNIT tier owns it.
 *
 * Same shape as bookings.ts: scope, filter, sort over rows the API already
 * scoped. Exists so a second index page can prove test-level ownership without
 * inventing new browser table coverage.
 */

import type { Viewer } from './bookings'

export interface Traveller {
  id: string
  name: string
  agencyId: string
  bookingCount: number
}

export type TravellerSortKey = 'name' | 'agencyId' | 'bookingCount'
export type SortDirection = 'asc' | 'desc'

/**
 * Row visibility by viewer. Same trust-boundary rules as bookings: agents see
 * their agency, travellers see themselves, admins see everyone.
 */
export function visibleTo(travellers: Traveller[], viewer: Viewer): Traveller[] {
  switch (viewer.role) {
    case 'admin':
      return travellers
    case 'agent':
      return travellers.filter((t) => t.agencyId === viewer.agencyId)
    case 'traveller':
      return travellers.filter((t) => t.id === viewer.id)
    default: {
      const _exhaustive: never = viewer.role
      return _exhaustive
    }
  }
}

export function filterTravellers(travellers: Traveller[], query: string): Traveller[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return travellers
  return travellers.filter((t) =>
    [t.name, t.agencyId].some((field) => field.toLowerCase().includes(needle)),
  )
}

export function sortTravellers(
  travellers: Traveller[],
  key: TravellerSortKey,
  direction: SortDirection,
): Traveller[] {
  const sign = direction === 'asc' ? 1 : -1
  return [...travellers].sort((a, b) => {
    const left = a[key]
    const right = b[key]
    if (typeof left === 'number' && typeof right === 'number') return (left - right) * sign
    return String(left).localeCompare(String(right)) * sign
  })
}
