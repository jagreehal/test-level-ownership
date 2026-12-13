import { story } from 'executable-stories-vitest'
import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { filterBookings, pageCount, paginate, sortBookings, visibleTo } from '../../src/lib/bookings';
import type { Booking, SortKey, Viewer } from '../../src/lib/bookings';
import { initialListIndexState, listIndexReducer } from '../../src/lib/list-index';
import type { ListIndexAction } from '../../src/lib/list-index';

// UNIT TIER — the same pure functions as bookings-list and list-index-state, but
// PROPERTY-BASED instead of example-based. Those files pin named cases; this one
// states rules that must hold for ANY rows, viewer, or action sequence, and lets
// fast-check search for a counterexample. Same level, other axis.
//
// A failure prints a seed and a shrunk counterexample; rerun with that seed to
// reproduce it. A failing property is a bug, never a flake to retry.

// Small pools on purpose: collisions (same agency, same id twice) are where bugs live.
const AGENCIES = ['agency-north', 'agency-south', 'agency-east'] as const
const TRAVELLERS = ['traveller-ada', 'traveller-bo', 'traveller-cy'] as const

const bookingArb: fc.Arbitrary<Booking> = fc.record({
  id: fc.uuid(),
  reference: fc.string({ unit: 'grapheme' }),
  travellerName: fc.string({ unit: 'grapheme' }),
  travellerId: fc.constantFrom(...TRAVELLERS),
  agencyId: fc.constantFrom(...AGENCIES),
  origin: fc.string({ unit: 'grapheme' }),
  destination: fc.string({ unit: 'grapheme' }),
  status: fc.constantFrom('draft', 'confirmed', 'cancelled'),
  costGbp: fc.integer({ min: 0, max: 100_000 }),
  // ISO strings sort chronologically only for 4-digit years; real bookings live there.
  createdAt: fc
    .date({ min: new Date('2000-01-01'), max: new Date('2099-12-31'), noInvalidDate: true })
    .map((d) => d.toISOString()),
})

const rowsArb = fc.array(bookingArb, { maxLength: 30 })

const viewerArb: fc.Arbitrary<Viewer> = fc.oneof(
  fc.record({ id: fc.constant('admin-root'), role: fc.constant('admin' as const), agencyId: fc.constant(null) }),
  fc.record({ id: fc.constant('agent-x'), role: fc.constant('agent' as const), agencyId: fc.constantFrom(...AGENCIES) }),
  fc.record({ id: fc.constantFrom(...TRAVELLERS), role: fc.constant('traveller' as const), agencyId: fc.constant(null) }),
)

const sortKeyArb = fc.constantFrom<SortKey>('reference', 'travellerName', 'destination', 'costGbp', 'createdAt')

const compareBy = (key: SortKey) => (a: Booking, b: Booking) =>
  key === 'costGbp' ? a.costGbp - b.costGbp : a[key].localeCompare(b[key])

describe('Booking list properties (unit, property-based)', () => {
  it('visibleTo never returns a row outside the viewer scope, for any rows and viewer', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'property'])
    story.given('any set of bookings and any viewer')
    story.then('every returned row is one the viewer may see, and none is invented')
    fc.assert(
      fc.property(rowsArb, viewerArb, (rows, viewer) => {
        const seen = visibleTo(rows, viewer)

        for (const b of seen) {
          expect(rows).toContain(b)

          if (viewer.role === 'agent') { expect(b.agencyId).toBe(viewer.agencyId) }

          if (viewer.role === 'traveller') { expect(b.travellerId).toBe(viewer.id) }
        }
      }),
    )
  })

  it('sorting is a stable permutation in the requested order', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'property'])
    story.given('any bookings, any sort key, either direction')
    story.then('the same rows come back, ordered, with ties in their original order')
    fc.assert(
      fc.property(rowsArb, sortKeyArb, fc.constantFrom('asc' as const, 'desc' as const), (rows, key, dir) => {
        const sorted = sortBookings(rows, key, dir)
        expect([...sorted].map((b) => b.id).toSorted()).toEqual(rows.map((b) => b.id).toSorted())
        const cmp = compareBy(key)
        const sign = dir === 'asc' ? 1 : -1

        for (let i = 1; i < sorted.length; i++) {
          const order = cmp(sorted[i - 1], sorted[i]) * sign
          expect(order).toBeLessThanOrEqual(0)

          if (order === 0) { expect(rows.indexOf(sorted[i - 1])).toBeLessThan(rows.indexOf(sorted[i])) }
        }
      }),
    )
  })

  it('searching for any part of a reference finds that booking', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'property'])
    story.given('any booking, and a query cut from its own reference')
    story.then('the booking is in the results')
    fc.assert(
      fc.property(bookingArb, fc.nat(), fc.nat(), (b, i, j) => {
        // Cut by grapheme: half a character is not a query anyone can type.
        const chars = Array.from(new Intl.Segmenter().segment(b.reference), (s) => s.segment)
        const [from, to] = [i, j].map((n) => n % (chars.length + 1)).toSorted((x, y) => x - y)
        expect(filterBookings([b], chars.slice(from, to).join(''))).toEqual([b])
      }),
    )
  })

  it('pages partition the rows: concatenated, they are the whole list', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'property'])
    story.given('any rows and any page size')
    story.then('walking every page yields each row exactly once, in order')
    fc.assert(
      fc.property(rowsArb, fc.integer({ min: 1, max: 12 }), (rows, size) => {
        const pages = Array.from({ length: pageCount(rows.length, size) }, (_, p) => paginate(rows, p + 1, size))
        expect(pages.flat()).toEqual(rows)

        for (const page of pages) { expect(page.length).toBeLessThanOrEqual(size) }
      }),
    )
  })
})

const ids = fc.constantFrom('a', 'b', 'c', 'd', 'e')
const queries = fc.constantFrom('', 'li', 'lis', 'por')

const actionArb: fc.Arbitrary<ListIndexAction> = fc.oneof(
  queries.map((value) => ({ type: 'searchInputChanged' as const, value })),
  queries.map((value) => ({ type: 'searchSettled' as const, value })),
  fc.constantFrom('reference', 'costGbp').map((key) => ({ type: 'sortToggled' as const, key })),
  fc.integer({ min: -3, max: 10 }).map((page) => ({ type: 'pageChanged' as const, page })),
  fc.constantFrom(10, 25, 50).map((pageSize) => ({ type: 'pageSizeChanged' as const, pageSize })),
  ids.map((id) => ({ type: 'rowToggled' as const, id })),
  fc.uniqueArray(ids, { maxLength: 3 }).map((idsOnPage) => ({ type: 'pageSelectionToggled' as const, idsOnPage })),
  fc.constant({ type: 'selectAllMatchingRequested' as const }),
  fc.constant({ type: 'selectionCleared' as const }),
)

const SELECTION_SAFE = new Set(['searchInputChanged', 'sortToggled', 'pageChanged', 'pageSizeChanged'])

describe('List index state machine properties (unit, property-based)', () => {
  it('invariants hold after any sequence of user actions', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'property'])
    story.given('any sequence of typing, settling, sorting, paging and selecting')
    story.then('page stays >= 1, selection has no duplicates, and select-all-matching excludes explicit ids')
    story.and('typing, sorting, paging and page size never change the selection')
    story.and('a settle repeating the applied query is a no-op')
    story.and('the header checkbox leaves its page all-selected or all-unselected')
    fc.assert(
      fc.property(fc.array(actionArb, { maxLength: 40 }), (actions) => {
        let state = initialListIndexState()

        for (const action of actions) {
          const next = listIndexReducer(state, action)
          expect(next.page).toBeGreaterThanOrEqual(1)
          expect(new Set(next.selectedIds).size).toBe(next.selectedIds.length)

          if (next.selectAllMatching) { expect(next.selectedIds).toEqual([]) }

          if (SELECTION_SAFE.has(action.type)) {
            expect(next.selectedIds).toBe(state.selectedIds)
            expect(next.selectAllMatching).toBe(state.selectAllMatching)
          }

          if (action.type === 'searchSettled' && action.value === state.appliedQuery) { expect(next).toBe(state) }

          if (action.type === 'pageSelectionToggled') {
            const on = action.idsOnPage.filter((id) => next.selectedIds.includes(id)).length
            expect([0, action.idsOnPage.length]).toContain(on)
          }

          state = next
        }
      }),
    )
  })
})
