import { story } from 'executable-stories-vitest'
import { describe, expect, it } from 'vitest'
import {
  filterBookings,
  pageCount,
  paginate,
  sortBookings,
  visibleTo,
  type Booking,
  type Viewer,
} from '../../src/lib/bookings'
import { BOOKINGS } from '../../src/server/bookings-store'

// UNIT TIER — the list rules of an index page, as pure functions.
//
// Every assertion in this file is a behaviour teams commonly prove by clicking
// through a browser: "search matches on traveller name", "sorting by cost is
// numeric", "an agent only sees their agency". None of them need a DOM. This is
// the level that stops those proofs from migrating upward.
const booking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 'bkg-001',
  reference: 'TM-1000',
  travellerName: 'Ada Okonkwo',
  travellerId: 'traveller-ada',
  agencyId: 'agency-north',
  origin: 'London',
  destination: 'Lisbon',
  status: 'confirmed',
  costGbp: 180,
  createdAt: '2024-01-01T00:00:00.000Z',
  ...overrides,
})

const ROWS: Booking[] = [
  booking({ id: 'a', reference: 'TM-1000', travellerName: 'Ada Okonkwo', costGbp: 90 }),
  booking({
    id: 'b',
    reference: 'TM-1001',
    travellerName: 'Bo Lindqvist',
    travellerId: 'traveller-bo',
    agencyId: 'agency-south',
    destination: 'Porto',
    costGbp: 1100,
    createdAt: '2024-02-01T00:00:00.000Z',
  }),
  booking({
    id: 'c',
    reference: 'TM-1002',
    travellerName: 'Cy Ferreira',
    travellerId: 'traveller-cy',
    destination: 'Bilbao',
    costGbp: 300,
    createdAt: '2024-03-01T00:00:00.000Z',
  }),
]

const asViewer = (overrides: Partial<Viewer>): Viewer => ({
  id: 'admin-root',
  role: 'admin',
  agencyId: null,
  ...overrides,
})

/**
 * The seed data is shared by every level above this one, so its shape is a
 * contract. These tests guard the properties that other tests silently rely on.
 */
describe('Seed data shape (unit)', () => {
  const countBy = (key: 'agencyId' | 'travellerId') =>
    BOOKINGS.reduce<Record<string, number>>((tally, row) => {
      tally[row[key]] = (tally[row[key]] ?? 0) + 1
      return tally
    }, {})

  it('splits agencies UNEVENLY, so count-only assertions cannot pass by luck', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'fixture', 'regression'])
    story.given('64 seeded bookings across two agencies')
    const tally = countBy('agencyId')
    story.json({ label: 'Bookings per agency', value: tally })

    story.when('the split is measured')
    story.then('the two agencies hold different numbers of bookings')
    // An even 32/32 split is the trap this guards. With equal sizes, a test that
    // asserts only "the count changed after switching agency" passes even when
    // the scope filter does nothing — the assertion is vacuous and looks fine.
    // Skewed sizes make that cheap assertion fail honestly.
    expect(tally['agency-north']).not.toBe(tally['agency-south'])
    expect(tally['agency-north']).toBe(39)
    expect(tally['agency-south']).toBe(25)

    story.and('together they account for every booking — none orphaned, none double-counted')
    expect(tally['agency-north'] + tally['agency-south']).toBe(BOOKINGS.length)
  })

  it('files each traveller under exactly one agency', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'fixture'])
    story.given('the seeded bookings')
    story.when('each traveller’s agencies are collected')
    const agenciesPerTraveller = new Map<string, Set<string>>()
    for (const row of BOOKINGS) {
      const seen = agenciesPerTraveller.get(row.travellerId) ?? new Set()
      seen.add(row.agencyId)
      agenciesPerTraveller.set(row.travellerId, seen)
    }

    story.then('no traveller straddles two agencies — otherwise scope assertions are incoherent')
    for (const [travellerId, agencies] of agenciesPerTraveller) {
      expect(agencies, `${travellerId} spans ${[...agencies].join(', ')}`).toHaveProperty('size', 1)
    }
  })

  it('does not correlate destination with traveller', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'fixture'])
    story.given('five travellers and four city pairs — coprime, so the cycles decouple')
    story.when('the destinations for one traveller are collected')
    const adaDestinations = new Set(
      BOOKINGS.filter((row) => row.travellerId === 'traveller-ada').map((row) => row.destination),
    )

    story.then('one traveller spans several destinations')
    // If these dimensions lined up, a search assertion would double as a
    // traveller assertion and neither failure could be told apart.
    expect(adaDestinations.size).toBeGreaterThan(1)
  })

  it('gives every traveller at least one booking, and one tenant none', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'fixture'])
    story.given('the seeded travellers')
    story.when('their booking counts are measured')
    story.then('each has bookings, so a traveller-scoped view is never accidentally empty')
    for (const count of Object.values(countBy('travellerId'))) {
      expect(count).toBeGreaterThan(0)
    }
    story.and('while agency-empty has none, which is what the empty-state branch renders from')
    expect(BOOKINGS.some((row) => row.agencyId === 'agency-empty')).toBe(false)
  })
})

describe('Booking visibility (unit)', () => {
  it('shows an admin every booking', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('three bookings across two agencies')
    story.when('an admin views the list')
    story.then('every booking is visible')
    expect(visibleTo(ROWS, asViewer({ role: 'admin' }))).toHaveLength(3)
  })

  it('limits an agent to their own agency', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'scope'])
    story.given('an agent belonging to agency-north')
    story.when('the list is scoped to them')
    story.then('only agency-north bookings are returned')
    const visible = visibleTo(ROWS, asViewer({ id: 'agent-north', role: 'agent', agencyId: 'agency-north' }))
    expect(visible.map((row) => row.id)).toEqual(['a', 'c'])
  })

  it('limits a traveller to their own bookings', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'scope'])
    story.given('a traveller in agency-north with one booking')
    story.when('the list is scoped to them')
    story.then('their agency colleagues’ bookings are not returned')
    const visible = visibleTo(
      ROWS,
      asViewer({ id: 'traveller-ada', role: 'traveller', agencyId: 'agency-north' }),
    )
    expect(visible.map((row) => row.id)).toEqual(['a'])
  })

  it('returns nothing for a tenant with no bookings', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'scope'])
    story.given('an agent belonging to an agency with no bookings')
    story.when('the list is scoped to them')
    story.then('the result is empty — the page-level empty state depends on this')
    expect(visibleTo(ROWS, asViewer({ role: 'agent', agencyId: 'agency-empty' }))).toEqual([])
  })
})

describe('Booking search (unit)', () => {
  it('matches a substring, not just a prefix', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('a traveller named Ada Okonkwo')
    story.when('the list is searched for "konkw"')
    story.then('the row matches — search is a contains, not a starts-with')
    expect(filterBookings(ROWS, 'konkw').map((row) => row.id)).toEqual(['a'])
  })

  it('ignores case and surrounding whitespace', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('a booking to Porto')
    story.when('the list is searched for "  PORTO "')
    story.then('the row still matches')
    expect(filterBookings(ROWS, '  PORTO ').map((row) => row.id)).toEqual(['b'])
  })

  it('searches reference, traveller, origin and destination', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('bookings departing London')
    story.when('the list is searched by origin city')
    story.then('origin is one of the searchable fields')
    expect(filterBookings(ROWS, 'London')).toHaveLength(3)
    expect(filterBookings(ROWS, 'TM-1002').map((row) => row.id)).toEqual(['c'])
  })

  it('returns everything for an empty query', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('an empty search box')
    story.when('the filter runs')
    story.then('no rows are removed')
    expect(filterBookings(ROWS, '   ')).toHaveLength(3)
  })

  it('returns nothing when no row matches', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'negative'])
    story.given('a query that matches no booking')
    story.when('the filter runs')
    story.then('the result is empty, and the table shows its no-match state')
    expect(filterBookings(ROWS, 'zzz-nothing')).toEqual([])
  })
})

describe('Booking sort (unit)', () => {
  it('compares cost numerically, not as text', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('costs of £90, £1100 and £300')
    story.when('the list is sorted ascending by cost')
    story.then('£90 sorts first — a string sort would put £1100 there')
    expect(sortBookings(ROWS, 'costGbp', 'asc').map((row) => row.costGbp)).toEqual([90, 300, 1100])
  })

  it('reverses on descending', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('the same three bookings')
    story.when('the list is sorted descending by cost')
    story.then('the order is exactly inverted')
    expect(sortBookings(ROWS, 'costGbp', 'desc').map((row) => row.costGbp)).toEqual([1100, 300, 90])
  })

  it('orders ISO createdAt chronologically', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('bookings created in January, February and March')
    story.when('the list is sorted ascending by createdAt')
    story.then('January comes first')
    expect(sortBookings(ROWS, 'createdAt', 'asc').map((row) => row.id)).toEqual(['a', 'b', 'c'])
  })

  it('does not mutate the input array', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('an existing row array')
    story.when('it is sorted')
    story.then('the original order is untouched — callers rely on a new reference')
    const before = ROWS.map((row) => row.id)
    sortBookings(ROWS, 'costGbp', 'desc')
    expect(ROWS.map((row) => row.id)).toEqual(before)
  })
})

describe('Booking pagination (unit)', () => {
  const rows = Array.from({ length: 7 }, (_, i) => i + 1)

  it('slices a 1-based page', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('seven rows at two per page')
    story.when('page 2 is requested')
    story.then('rows three and four are returned')
    expect(paginate(rows, 2, 2)).toEqual([3, 4])
  })

  it('returns a short final page rather than padding', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('seven rows at two per page')
    story.when('the last page is requested')
    story.then('it contains the single remaining row')
    expect(paginate(rows, 4, 2)).toEqual([7])
  })

  it('clamps a page beyond the end to the last page', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'edge'])
    story.given('seven rows at two per page')
    story.when('page 99 is requested — e.g. a stale URL after rows were deleted')
    story.then('the last page is returned instead of an empty table')
    expect(paginate(rows, 99, 2)).toEqual([7])
  })

  it('reports at least one page even with no rows', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'edge'])
    story.given('an empty result set')
    story.when('the page count is computed')
    story.then('it is 1, so the footer never reads "Page 1 of 0"')
    expect(pageCount(0, 25)).toBe(1)
    expect(pageCount(64, 10)).toBe(7)
  })
})
