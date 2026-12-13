/**
 * Booking list domain logic — pure, no DOM, no network. UNIT tier owns all of it.
 *
 * This module exists to make one boundary obvious: everything a list page does
 * to its rows (scope, filter, sort, paginate) is a *function*, so it belongs at
 * the cheapest level. A table component re-deriving these rules in a `useMemo`
 * is what pushes coverage up into the browser.
 */

export type ViewerRole = 'traveller' | 'agent' | 'admin'

/** Who is looking, and which agency they belong to. Drives row visibility. */
export interface Viewer {
  id: string
  role: ViewerRole
  agencyId: string | null
}

export type BookingStatus = 'draft' | 'confirmed' | 'cancelled'

export interface Booking {
  id: string
  reference: string
  travellerName: string
  travellerId: string
  agencyId: string
  origin: string
  destination: string
  status: BookingStatus
  costGbp: number
  createdAt: string
}

export type SortKey = 'reference' | 'travellerName' | 'destination' | 'costGbp' | 'createdAt'
export type SortDirection = 'asc' | 'desc'

export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const
export const DEFAULT_PAGE_SIZE = 25

/**
 * Row visibility by viewer. This is a trust boundary, not a convenience filter:
 * a traveller must never see another traveller's booking, and an agent must
 * never see another agency's. Deliberately kept pure and unit-tested rather
 * than expressed as a query filter, so the rule is provable in isolation.
 *
 * The server applies the same rule (see src/server/bookings-store.ts) — the
 * client copy is for rendering, never for enforcement.
 */
export function visibleTo(bookings: Booking[], viewer: Viewer): Booking[] {
  switch (viewer.role) {
    case 'admin':
      return bookings
    case 'agent':
      return bookings.filter((b) => b.agencyId === viewer.agencyId)
    case 'traveller':
      return bookings.filter((b) => b.travellerId === viewer.id)
    default: {
      const _exhaustive: never = viewer.role
      return _exhaustive
    }
  }
}

/** Case-insensitive "contains" across the columns a user can reasonably search. */
export function filterBookings(bookings: Booking[], query: string): Booking[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return bookings
  return bookings.filter((b) =>
    [b.reference, b.travellerName, b.origin, b.destination].some((field) =>
      field.toLowerCase().includes(needle),
    ),
  )
}

/**
 * Stable sort. `costGbp` compares numerically; everything else compares as a
 * string (`createdAt` is ISO, so lexicographic order is chronological order).
 * Returns a new array — callers rely on referential change to re-render.
 */
export function sortBookings(
  bookings: Booking[],
  key: SortKey,
  direction: SortDirection,
): Booking[] {
  const sign = direction === 'asc' ? 1 : -1
  return [...bookings].sort((a, b) => {
    const left = a[key]
    const right = b[key]
    if (typeof left === 'number' && typeof right === 'number') return (left - right) * sign
    return String(left).localeCompare(String(right)) * sign
  })
}

/** 1-based page slicing. Out-of-range pages clamp to the last available page. */
export function paginate<T>(rows: T[], page: number, pageSize: number): T[] {
  const lastPage = Math.max(1, Math.ceil(rows.length / pageSize))
  const safePage = Math.min(Math.max(1, page), lastPage)
  const start = (safePage - 1) * pageSize
  return rows.slice(start, start + pageSize)
}

export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize))
}
