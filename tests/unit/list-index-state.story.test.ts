import { story } from 'executable-stories-vitest'
import { describe, expect, it } from 'vitest'
import {
  initialListIndexState,
  listIndexReducer,
  selectionCount,
  shouldOfferSelectAll,
  type ListIndexAction,
  type ListIndexState,
} from '../../src/lib/list-index'

// UNIT TIER — the index page's state machine.
//
// This file is the point of the whole exercise. Every test here describes an
// *interaction* bug: a debounce firing at the wrong moment, a page-size change
// dropping a selection, a sort click losing the user's place. Those are the bugs
// that feel like they need a real browser, and so end up chased with retries and
// waits in a Playwright helper. They do not need a browser. They need the state
// transitions to be a function.
const run = (state: ListIndexState, ...actions: ListIndexAction[]) =>
  actions.reduce(listIndexReducer, state)

describe('List index search (unit)', () => {
  it('typing never touches the selection', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('a row already selected')
    const selected = run(initialListIndexState(), { type: 'rowToggled', id: 'bkg-001' })

    story.when('the user types into the search box')
    const typed = run(selected, { type: 'searchInputChanged', value: 'lis' })

    story.then('the selection is intact — only an applied query may clear it')
    expect(typed.selectedIds).toEqual(['bkg-001'])
    expect(typed.searchInput).toBe('lis')
    expect(typed.appliedQuery).toBe('')
  })

  it('applying a genuinely new query clears the selection and resets to page 1', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('a selection made on page 3')
    const state = run(
      initialListIndexState(),
      { type: 'pageChanged', page: 3 },
      { type: 'rowToggled', id: 'bkg-001' },
    )

    story.when('the debounced search settles on a new value')
    const settled = run(state, { type: 'searchSettled', value: 'porto' })

    story.then('the selection is cleared — the user must not act on rows they can no longer see')
    expect(settled.selectedIds).toEqual([])
    expect(settled.selectAllMatching).toBe(false)
    story.and('the page resets, because page 3 of a different result set is meaningless')
    expect(settled.page).toBe(1)
  })

  /**
   * THE REGRESSION THIS TEMPLATE EXISTS TO WARN ABOUT.
   *
   * A debounce timer scheduled while the user was typing fires *after* they have
   * ticked a row. Its value is one already applied, so it carries no new
   * information — but a naive implementation still treats it as a query change,
   * clears the selection, and the confirm dialog opens reading "Delete 0
   * bookings".
   *
   * In a real browser this reproduces only under the right typing latency, which
   * is precisely why teams tend to absorb it with a retry loop in the browser
   * suite instead of fixing it. Here it is a two-line assertion.
   */
  it('a repeat settle for an already-applied query is a no-op', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'regression', 'race'])
    story.given('a search for "lisbon" already applied, and a row then selected')
    const state = run(
      initialListIndexState(),
      { type: 'searchInputChanged', value: 'lisbon' },
      { type: 'searchSettled', value: 'lisbon' },
      { type: 'rowToggled', id: 'bkg-001' },
    )
    expect(state.selectedIds).toEqual(['bkg-001'])

    story.when('a late debounce fires again with the same value')
    const settled = listIndexReducer(state, { type: 'searchSettled', value: 'lisbon' })

    story.then('nothing changes — the selection survives, so a bulk action still targets 1 row')
    expect(settled.selectedIds).toEqual(['bkg-001'])
    story.and('the state object is returned by identity, so React does not re-render either')
    expect(settled).toBe(state)
  })

  it('clearing the search back to empty is a real change and does clear', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('a query applied and a row selected')
    const state = run(
      initialListIndexState(),
      { type: 'searchSettled', value: 'lisbon' },
      { type: 'rowToggled', id: 'bkg-001' },
    )

    story.when('the search is cleared and the debounce settles on empty')
    const settled = listIndexReducer(state, { type: 'searchSettled', value: '' })

    story.then('the wider row set is shown and the selection is dropped with it')
    expect(settled.appliedQuery).toBe('')
    expect(settled.selectedIds).toEqual([])
  })
})

describe('List index sort and paging (unit)', () => {
  it('toggles direction when the same column is clicked twice', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('an unsorted list')
    story.when('the Cost header is clicked twice')
    const once = listIndexReducer(initialListIndexState(), { type: 'sortToggled', key: 'costGbp' })
    const twice = listIndexReducer(once, { type: 'sortToggled', key: 'costGbp' })

    story.then('the first click sorts ascending and the second reverses it')
    expect(once).toMatchObject({ sortKey: 'costGbp', sortDirection: 'asc' })
    expect(twice).toMatchObject({ sortKey: 'costGbp', sortDirection: 'desc' })
  })

  it('starts a different column ascending rather than inheriting the old direction', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'edge'])
    story.given('the list sorted descending by cost')
    const state = run(
      initialListIndexState(),
      { type: 'sortToggled', key: 'costGbp' },
      { type: 'sortToggled', key: 'costGbp' },
    )

    story.when('a different column is clicked')
    const next = listIndexReducer(state, { type: 'sortToggled', key: 'travellerName' })

    story.then('it starts ascending — inheriting "desc" would surprise the user')
    expect(next).toMatchObject({ sortKey: 'travellerName', sortDirection: 'asc' })
  })

  it('keeps the selection when sorting, because the matching set has not changed', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'regression'])
    story.given('two rows selected')
    const state = run(
      initialListIndexState(),
      { type: 'rowToggled', id: 'bkg-001' },
      { type: 'rowToggled', id: 'bkg-002' },
    )

    story.when('the user re-sorts the list')
    const sorted = listIndexReducer(state, { type: 'sortToggled', key: 'reference' })

    story.then('both rows are still selected')
    expect(sorted.selectedIds).toEqual(['bkg-001', 'bkg-002'])
  })

  it('keeps the selection when the page size changes', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'regression'])
    story.given('a row selected at 25 rows per page')
    const state = run(initialListIndexState(), { type: 'rowToggled', id: 'bkg-001' })

    story.when('the user switches to 50 rows per page')
    const resized = listIndexReducer(state, { type: 'pageSizeChanged', pageSize: 50 })

    story.then('the selection survives — a wider window over the same rows removes nothing')
    expect(resized.selectedIds).toEqual(['bkg-001'])
    expect(resized.pageSize).toBe(50)
    expect(resized.page).toBe(1)
  })

  it('never pages below 1', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'edge'])
    story.given('the first page')
    story.when('a previous-page action arrives anyway')
    story.then('the page clamps to 1 instead of going to 0')
    expect(listIndexReducer(initialListIndexState(), { type: 'pageChanged', page: 0 }).page).toBe(1)
  })
})

describe('List index selection (unit)', () => {
  it('toggles a row off when clicked twice', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('an empty selection')
    story.when('the same row is ticked and unticked')
    story.then('the selection is empty again')
    const state = run(
      initialListIndexState(),
      { type: 'rowToggled', id: 'bkg-001' },
      { type: 'rowToggled', id: 'bkg-001' },
    )
    expect(state.selectedIds).toEqual([])
  })

  it('adds every row on the page, then removes them all on a second click', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('three rows on the current page')
    const idsOnPage = ['a', 'b', 'c']
    story.when('the header checkbox is clicked twice')
    const on = listIndexReducer(initialListIndexState(), { type: 'pageSelectionToggled', idsOnPage })
    const off = listIndexReducer(on, { type: 'pageSelectionToggled', idsOnPage })

    story.then('all three are selected, then none are')
    expect(on.selectedIds).toEqual(['a', 'b', 'c'])
    expect(off.selectedIds).toEqual([])
  })

  it('leaves rows selected on other pages alone', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'edge'])
    story.given('a row selected on page 1')
    const state = run(initialListIndexState(), { type: 'rowToggled', id: 'page-1-row' })

    story.when('the user moves to page 2 and unticks that page’s header checkbox')
    const next = run(
      state,
      { type: 'pageChanged', page: 2 },
      { type: 'pageSelectionToggled', idsOnPage: ['page-2-row'] },
      { type: 'pageSelectionToggled', idsOnPage: ['page-2-row'] },
    )

    story.then('the page 1 selection is untouched')
    expect(next.selectedIds).toEqual(['page-1-row'])
  })

  it('reports the full matching total once select-all-matching is on', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('64 matching bookings and select-all requested')
    const state = listIndexReducer(initialListIndexState(), { type: 'selectAllMatchingRequested' })

    story.when('the selection count is read for a confirm dialog')
    story.then('it reports 64, not the number of visible checkboxes')
    expect(selectionCount(state, 64)).toBe(64)
    expect(state.selectedIds).toEqual([])
  })

  it('drops out of select-all-matching as soon as one row is toggled', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'edge'])
    story.given('select-all-matching active')
    const state = listIndexReducer(initialListIndexState(), { type: 'selectAllMatchingRequested' })

    story.when('the user unticks a single row')
    const next = listIndexReducer(state, { type: 'rowToggled', id: 'bkg-001' })

    story.then('the mode ends — "all 64" and "all but one" must not be confusable')
    expect(next.selectAllMatching).toBe(false)
  })
})

describe('Select-all banner visibility (unit)', () => {
  const withSelection = (ids: string[]) =>
    ids.reduce<ListIndexState>(
      (state, id) => listIndexReducer(state, { type: 'rowToggled', id }),
      initialListIndexState(),
    )

  it('offers select-all once the page is full and more rows match', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('all 10 rows on the page selected out of 64 matching')
    story.when('the banner visibility is computed')
    story.then('the offer is shown')
    const ids = Array.from({ length: 10 }, (_, i) => `row-${i}`)
    expect(shouldOfferSelectAll(withSelection(ids), ids, 64)).toBe(true)
  })

  it('stays hidden when the page is only partly selected', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('2 of 10 rows selected')
    story.when('the banner visibility is computed')
    story.then('nothing is offered — the user has not signalled "all" yet')
    const ids = Array.from({ length: 10 }, (_, i) => `row-${i}`)
    expect(shouldOfferSelectAll(withSelection(['row-0', 'row-1']), ids, 64)).toBe(false)
  })

  it('stays hidden when the page already holds every matching row', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'edge'])
    story.given('all 3 matching rows fit on one page and are selected')
    story.when('the banner visibility is computed')
    story.then('there is nothing beyond the page to select')
    const ids = ['a', 'b', 'c']
    expect(shouldOfferSelectAll(withSelection(ids), ids, 3)).toBe(false)
  })

  it('stays hidden on an empty page', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'edge'])
    story.given('a page with no rows')
    story.when('the banner visibility is computed')
    story.then('no offer is made')
    expect(shouldOfferSelectAll(initialListIndexState(), [], 0)).toBe(false)
  })
})
