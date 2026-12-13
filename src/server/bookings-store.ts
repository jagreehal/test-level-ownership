import { visibleTo, type Booking, type Viewer, type ViewerRole } from '../lib/bookings'
import { visibleTo as visibleTravellers, type Traveller } from '../lib/travellers'

/**
 * In-process booking data. A real product reads a database here; the shape of
 * the seam is what matters — `listBookings` takes a viewer and returns only the
 * rows that viewer is allowed to see.
 */

/**
 * Four city pairs against five travellers — coprime lengths, so a traveller is
 * not permanently welded to one route. Correlated fixture dimensions make a
 * search assertion accidentally also a traveller assertion, which hides which
 * one actually broke.
 */
const CITIES = [
  ['London', 'Lisbon'],
  ['Manchester', 'Porto'],
  ['Bristol', 'Bilbao'],
  ['Leeds', 'Lyon'],
] as const

/**
 * Agency membership belongs to the traveller, not to the booking index. Deriving
 * it keeps the data coherent: a traveller cannot end up with bookings filed under
 * two different agencies.
 *
 * The split is deliberately UNEVEN — three travellers north, two south. An evenly
 * split fixture is the more obvious thing to write and it is a trap: with 32 rows
 * each, an assertion like "the count changed after switching agency" passes even
 * when the scope filter does nothing at all. Skewed sizes make the cheap
 * assertion fail honestly, so a test has to be wrong on purpose to pass wrongly.
 */
/**
 * Seed travellers — unevenly split (3 north / 2 south) for the same reason
 * bookings are: equal sizes make vacuous count assertions pass. Exported so the
 * travellers index reuses this seed rather than inventing a second one.
 */
export const TRAVELLERS = [
  { id: 'traveller-ada', name: 'Ada Okonkwo', agencyId: 'agency-north' },
  { id: 'traveller-bo', name: 'Bo Lindqvist', agencyId: 'agency-north' },
  { id: 'traveller-cy', name: 'Cy Ferreira', agencyId: 'agency-north' },
  { id: 'traveller-di', name: 'Di Nakamura', agencyId: 'agency-south' },
  { id: 'traveller-eo', name: 'Eo Marchetti', agencyId: 'agency-south' },
] as const

/**
 * Deterministic seed data — 64 bookings, no randomness, so every level sees the
 * same rows. Determinism is a testing requirement, not a shortcut: a fixture that
 * shuffles forces assertions to get vaguer the higher up the stack you go.
 *
 * The resulting distribution is asserted in
 * tests/unit/bookings-list.story.test.ts, so the skew above cannot quietly drift
 * back to even and re-arm the trap it exists to prevent.
 */
export const BOOKINGS: Booking[] = Array.from({ length: 64 }, (_, i) => {
  const traveller = TRAVELLERS[i % TRAVELLERS.length]
  const [origin, destination] = CITIES[i % CITIES.length]
  const statuses = ['draft', 'confirmed', 'cancelled'] as const
  return {
    id: `bkg-${String(i + 1).padStart(3, '0')}`,
    reference: `TM-${1000 + i}`,
    travellerName: traveller.name,
    travellerId: traveller.id,
    agencyId: traveller.agencyId,
    origin,
    destination,
    status: statuses[i % statuses.length],
    costGbp: 120 + i * 7,
    // Fixed epoch, one day apart, so `createdAt` ordering is stable forever.
    createdAt: new Date(Date.UTC(2024, 0, 1 + i)).toISOString(),
  }
})

/** Viewers the demo app and the e2e suite can switch between. */
export const VIEWERS: Record<string, Viewer> = {
  'traveller-ada': { id: 'traveller-ada', role: 'traveller', agencyId: 'agency-north' },
  'agent-north': { id: 'agent-north', role: 'agent', agencyId: 'agency-north' },
  'agent-south': { id: 'agent-south', role: 'agent', agencyId: 'agency-south' },
  'admin-root': { id: 'admin-root', role: 'admin', agencyId: null },
  // A real, empty tenant. Index pages need a genuine zero-row viewer to
  // exercise the empty-state branch — faking it with a filter that matches
  // nothing tests the filter, not the branch.
  'agent-empty': { id: 'agent-empty', role: 'agent', agencyId: 'agency-empty' },
}

export function resolveViewer(id: string | undefined | null): Viewer | null {
  if (!id) return null
  return VIEWERS[id] ?? null
}

/**
 * The authoritative scope filter. The client re-derives visibility for
 * rendering, but this is the copy that enforces it — never trust the caller to
 * ask only for rows it may have.
 */
export function listBookings(viewer: Viewer): Booking[] {
  return visibleTo(BOOKINGS, viewer)
}

function bookingCountFor(travellerId: string): number {
  return BOOKINGS.filter((row) => row.travellerId === travellerId).length
}

/** All travellers with booking counts derived from the bookings seed. */
export const TRAVELLERS_WITH_COUNTS: Traveller[] = TRAVELLERS.map((t) => ({
  id: t.id,
  name: t.name,
  agencyId: t.agencyId,
  bookingCount: bookingCountFor(t.id),
}))

/**
 * Authoritative traveller scope — same trust boundary as listBookings.
 */
export function listTravellers(viewer: Viewer): Traveller[] {
  return visibleTravellers(TRAVELLERS_WITH_COUNTS, viewer)
}

export type { ViewerRole, Traveller }
