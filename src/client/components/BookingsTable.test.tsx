import { composeStories } from '@storybook/react-vite'
import { BOOKINGS } from '@/server/bookings-store'
import { beforeAll, describe, expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { SORTED_BY_REFERENCE, TableHarness } from './BookingsTable.harness'

/**
 * COMPONENT TIER — every claim about the bookings table.
 *
 * Two ownership models sit in this file on purpose, per README → Where the claim lives.
 *
 * The first describe block uses MODEL 3: the state lives in
 * BookingsTable.stories.tsx where a person can open it, and only the claim
 * lives here. Change the fixture once, in the story, and both audiences move.
 *
 * The second uses MODEL 4: no story at all. Sort, paginate, page size and
 * selection each render the same sixty-four rows and differ only in what gets
 * clicked. They prove technical claims, and a catalogue full of identical
 * tables helps nobody.
 *
 * Both blocks run in the same real Chromium, with the same production
 * stylesheet, in the same Vitest project. The models differ in who owns the
 * fixture, not in fidelity.
 */

// Deferred: `meta.args` calls fn() at module scope, and a top-level import
// makes that spy look for a Vitest suite that has not started yet. See the
// README → Component-tier sharp edges.
const load = async () => composeStories(await import('./BookingsTable.stories'))
let stories: Awaited<ReturnType<typeof load>>

beforeAll(async () => {
  stories = await load()
})

describe('states worth browsing (model 3: story owns the fixture)', () => {
  test('a loading table hides its rows', async () => {
    await stories.Loading.run()

    await expect.element(page.getByTestId('bookings-table-loading')).toBeInTheDocument()
    await expect.element(page.getByText('TM-1000')).not.toBeInTheDocument()
  })

  test('an empty result set says so', async () => {
    await stories.Empty.run()

    await expect.element(page.getByText('No bookings match.')).toBeInTheDocument()
  })

  test('a caller can replace the empty message', async () => {
    await stories.CustomEmptyState.run()

    await expect.element(page.getByText('This agency has no bookings yet.')).toBeInTheDocument()
    await expect.element(page.getByText('No bookings match.')).not.toBeInTheDocument()
  })
})

describe('mechanics nobody browses (model 4: no story)', () => {
  const renderTable = (initial = SORTED_BY_REFERENCE) =>
    render(<TableHarness data={BOOKINGS} initial={initial} />)

  const BY_DATE_DESC = { pageSize: 10, sortKey: 'createdAt', sortDirection: 'desc' } as const

  /**
   * The common mistake is asserting only the first click. The bug users hit is
   * the second click failing to reverse, so the toggle is the behaviour to own.
   */
  test('sorting toggles both directions and reports it to assistive tech', async () => {
    const screen = await render(<TableHarness data={BOOKINGS} initial={BY_DATE_DESC} />)
    const header = screen.getByRole('button', { name: /^Reference/ })

    await header.click()
    await expect.element(screen.getByRole('row').nth(1)).toMatchTextContent('TM-1000')
    await expect
      .element(screen.getByRole('columnheader', { name: /Reference/ }))
      .toHaveAttribute('aria-sort', 'ascending')

    await header.click()
    await expect.element(screen.getByRole('row').nth(1)).toMatchTextContent('TM-1063')
    await expect
      .element(screen.getByRole('columnheader', { name: /Reference/ }))
      .toHaveAttribute('aria-sort', 'descending')
  })

  test('a numeric column compares numerically, not lexicographically', async () => {
    const screen = await render(<TableHarness data={BOOKINGS} initial={BY_DATE_DESC} />)

    await screen.getByRole('button', { name: /^Cost/ }).click()
    await expect.element(screen.getByRole('row').nth(1)).toMatchTextContent('£120')
  })

  /** 64 rows at 10 a page is 7 pages, so first and last are far apart. */
  test('all four pagination controls move the window and disable at the edges', async () => {
    const screen = await renderTable()
    const pageInfo = screen.getByTestId('bookings-page-info')

    await expect.element(pageInfo).toHaveTextContent('Page 1 of 7')
    await expect.element(screen.getByRole('button', { name: 'First page' })).toBeDisabled()
    await expect.element(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()

    await screen.getByRole('button', { name: 'Next page' }).click()
    await expect.element(pageInfo).toHaveTextContent('Page 2 of 7')
    await expect.element(screen.getByRole('row').nth(1)).toMatchTextContent('TM-1010')

    await screen.getByRole('button', { name: 'Previous page' }).click()
    await expect.element(pageInfo).toHaveTextContent('Page 1 of 7')
    await expect.element(screen.getByRole('row').nth(1)).toMatchTextContent('TM-1000')

    await screen.getByRole('button', { name: 'Last page' }).click()
    await expect.element(pageInfo).toHaveTextContent('Page 7 of 7')
    await expect.element(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
    await expect.element(screen.getByRole('button', { name: 'Last page' })).toBeDisabled()

    await screen.getByRole('button', { name: 'First page' }).click()
    await expect.element(pageInfo).toHaveTextContent('Page 1 of 7')
  })

  /**
   * One representative change proves the behaviour. Looping 10/25/50/100 to
   * check the options render would test the Select primitive, not this table.
   */
  test('changing the page size resizes the window', async () => {
    const screen = await renderTable()

    expect(screen.getByRole('row').elements()).toHaveLength(11) // 1 header + 10 rows
    await expect.element(screen.getByTestId('bookings-page-info')).toHaveTextContent('Page 1 of 7')

    await screen.getByTestId('bookings-page-size').click()
    // The Select portals its options outside the rendered container.
    await page.getByRole('option', { name: '50' }).click()

    expect(screen.getByRole('row').elements()).toHaveLength(51)
    await expect.element(screen.getByTestId('bookings-page-info')).toHaveTextContent('Page 1 of 2')
  })

  test('the header checkbox selects the current page only', async () => {
    const screen = await renderTable()

    await screen.getByTestId('bookings-select-page').click()

    for (const checkbox of screen.getByRole('checkbox', { name: /^Select TM-/ }).all()) {
      await expect.element(checkbox).toBeChecked()
    }
  })

  /**
   * The banner appears once a full page is ticked and more rows match beyond
   * it: the moment intent outruns what the user can reach.
   */
  test('select-all appears only when more rows match than fit on the page', async () => {
    const screen = await renderTable()

    await expect
      .element(screen.getByTestId('bookings-select-all-banner'))
      .not.toBeInTheDocument()

    await screen.getByTestId('bookings-select-page').click()
    await expect.element(screen.getByTestId('bookings-select-all-banner')).toBeInTheDocument()

    await screen.getByRole('button', { name: 'Select all 64' }).click()
    await expect
      .element(screen.getByTestId('bookings-select-all-active'))
      .toMatchTextContent('All 64 matching bookings are selected.')

    // In select-all mode rows cannot be unticked, or "all 64" and "all but this
    // one" become indistinguishable to the caller.
    await expect
      .element(screen.getByRole('checkbox', { name: /^Select TM-/ }).nth(0))
      .toBeDisabled()
  })

  test('clearing select-all returns to an empty, editable selection', async () => {
    const screen = await renderTable()

    await screen.getByTestId('bookings-select-page').click()
    await screen.getByRole('button', { name: 'Select all 64' }).click()
    await screen.getByRole('button', { name: 'Clear selection' }).click()

    await expect
      .element(screen.getByTestId('bookings-select-all-active'))
      .not.toBeInTheDocument()
    await expect
      .element(screen.getByRole('checkbox', { name: /^Select TM-/ }).nth(0))
      .not.toBeChecked()
  })

  /**
   * Regression guard for the interaction bug this template warns about:
   * changing the page size must not drop a selection, because the matching row
   * set has not changed. The reducer owns the rule, and this proves the wiring
   * honours it.
   */
  test('a selection survives a page-size change', async () => {
    const screen = await renderTable()

    await screen.getByRole('checkbox', { name: 'Select TM-1000' }).click()
    await expect.element(screen.getByRole('checkbox', { name: 'Select TM-1000' })).toBeChecked()

    await screen.getByTestId('bookings-page-size').click()
    await page.getByRole('option', { name: '50' }).click()

    await expect.element(screen.getByRole('checkbox', { name: 'Select TM-1000' })).toBeChecked()
  })
})
