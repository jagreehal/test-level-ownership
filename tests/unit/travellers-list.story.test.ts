import { story } from 'executable-stories-vitest'
import { describe, expect, it } from 'vitest'
import {
  filterTravellers,
  sortTravellers,
  visibleTo,
  type Traveller,
} from '../../src/lib/travellers'
import type { Viewer } from '../../src/lib/bookings'
import { TRAVELLERS_WITH_COUNTS } from '../../src/server/bookings-store'

// UNIT TIER — traveller list rules. Same job as bookings-list: keep scope /
// filter / sort at the cheapest level so a second index never needs a second
// browser suite for table mechanics.

const traveller = (overrides: Partial<Traveller> = {}): Traveller => ({
  id: 'traveller-ada',
  name: 'Ada Okonkwo',
  agencyId: 'agency-north',
  bookingCount: 13,
  ...overrides,
})

const ROWS: Traveller[] = [
  traveller(),
  traveller({
    id: 'traveller-bo',
    name: 'Bo Lindqvist',
    agencyId: 'agency-north',
    bookingCount: 13,
  }),
  traveller({
    id: 'traveller-di',
    name: 'Di Nakamura',
    agencyId: 'agency-south',
    bookingCount: 12,
  }),
]

const asViewer = (overrides: Partial<Viewer>): Viewer => ({
  id: 'admin-root',
  role: 'admin',
  agencyId: null,
  ...overrides,
})

describe('Seed data shape (unit · travellers)', () => {
  it('splits agencies UNEVENLY (3 north / 2 south)', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'fixture', 'regression'])
    story.given('five seeded travellers')
    const north = TRAVELLERS_WITH_COUNTS.filter((t) => t.agencyId === 'agency-north')
    const south = TRAVELLERS_WITH_COUNTS.filter((t) => t.agencyId === 'agency-south')

    story.when('the split is measured')
    story.then('north and south hold different counts — equal sizes would make count assertions vacuous')
    expect(north).toHaveLength(3)
    expect(south).toHaveLength(2)
    expect(TRAVELLERS_WITH_COUNTS).toHaveLength(5)
  })

  it('attaches a positive booking count derived from the bookings seed', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'fixture'])
    story.given('travellers-with-counts')
    story.then('every traveller has at least one booking')
    for (const row of TRAVELLERS_WITH_COUNTS) {
      expect(row.bookingCount).toBeGreaterThan(0)
    }
  })
})

describe('visibleTo (unit · travellers)', () => {
  it('gives an admin every traveller', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    expect(visibleTo(ROWS, asViewer({ role: 'admin' }))).toHaveLength(3)
  })

  it('never returns another agency’s travellers to an agent', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'security'])
    const scoped = visibleTo(
      ROWS,
      asViewer({ id: 'agent-south', role: 'agent', agencyId: 'agency-south' }),
    )
    expect(scoped.map((t) => t.id)).toEqual(['traveller-di'])
  })

  it('never returns another traveller to a traveller viewer', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'security'])
    const scoped = visibleTo(
      ROWS,
      asViewer({ id: 'traveller-ada', role: 'traveller', agencyId: 'agency-north' }),
    )
    expect(scoped.map((t) => t.id)).toEqual(['traveller-ada'])
  })
})

describe('filter and sort (unit · travellers)', () => {
  it('filters by name or agency', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    expect(filterTravellers(ROWS, 'south').map((t) => t.id)).toEqual(['traveller-di'])
    expect(filterTravellers(ROWS, 'ada').map((t) => t.id)).toEqual(['traveller-ada'])
  })

  it('sorts booking count numerically', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    const sorted = sortTravellers(ROWS, 'bookingCount', 'asc')
    expect(sorted.map((t) => t.bookingCount)).toEqual([12, 13, 13])
  })
})
