import { expect, test } from '@playwright/test'
import { bookingsIndexPage } from '../pages/bookings-index.page'

/**
 * ⚠️ THIS FILE IS AN ANTI-PATTERN, KEPT ON PURPOSE. ⚠️
 *
 * Every test below passes. That is the whole problem.
 *
 * Nothing here is broken, badly written, or flaky. A reviewer reading it sees
 * careful assertions and green ticks, and approves. The cost is invisible at
 * review time and arrives later, in three instalments:
 *
 *  1. **Duplication.** Each of these re-proves something
 *     BookingsTable.test.tsx already owns — see the `owner` annotation on each
 *     test. Two levels now describe one behaviour, so a change to the table
 *     breaks tests in two places and the team learns to update both instead of
 *     asking why both exist.
 *
 *  2. **Multiplication.** These specs are per-entity, but the behaviour is
 *     per-component. Add travellers, invoices and agencies index pages and you
 *     have four copies. The shared page object makes each new copy nearly free to
 *     write, which is what makes the drift accelerate rather than stall.
 *
 *  3. **Displacement.** Time spent here is time not spent on the journeys in
 *     e2e/full/bookings.story.spec.ts — scope, the zero-row gate, fail-closed
 *     deep links — which nothing else can prove. Suites like this one look
 *     thorough while leaving the genuinely browser-only risks uncovered.
 *
 * Run it to see the trade for yourself:
 *
 *   SHOW_ANTIPATTERN=1 pnpm test:e2e e2e/anti-patterns
 *
 * Compare the wall-clock time against `pnpm test:component`, which proves the
 * same behaviours plus the ones this file cannot reach (aria-sort, numeric sort,
 * disabled edge states, selection surviving a page-size change).
 *
 * Skipped by default so it costs the suite nothing.
 */
const SHOW = process.env.SHOW_ANTIPATTERN === '1'

test.describe(SHOW ? 'Anti-pattern · table mechanics in the browser' : 'Anti-pattern · skipped', () => {
  test.skip(!SHOW, 'Anti-pattern demo — set SHOW_ANTIPATTERN=1 to run.')

  test.beforeEach(async ({ page }) => {
    await bookingsIndexPage(page).goto('admin-root')
    await expect(page.getByTestId('bookings-count')).toHaveText('64 bookings')
  })

  /** owner: BookingsTable.test.tsx → "sorting toggles both directions and reports it to assistive tech" */
  test('column sort toggles Reference ascending and descending', async ({ page }) => {
    const firstRow = () => page.locator('tr[data-testid^="bookings-row-"]').first()
    const header = page.getByRole('button', { name: /^Reference/ })

    await header.click()
    const ascending = await firstRow().textContent()
    await header.click()
    await expect.poll(() => firstRow().textContent()).not.toEqual(ascending)

    // Note how much weaker this is than the story that owns it: no aria-sort
    // check, and the assertion is "something changed" rather than "TM-1063 is
    // now first", because seed data is awkward to reason about from here.
  })

  /** owner: BookingsTable.test.tsx → "a numeric column compares numerically, not lexicographically" */
  test('column sort toggles Cost', async ({ page }) => {
    const header = page.getByRole('button', { name: /^Cost/ })
    const firstRow = () => page.locator('tr[data-testid^="bookings-row-"]').first()
    await header.click()
    const first = await firstRow().textContent()
    await header.click()
    await expect.poll(() => firstRow().textContent()).not.toEqual(first)
  })

  /** owner: BookingsTable.test.tsx → "changing the page size resizes the window" */
  test('rows per page updates the page size to 10/25/50/100', async ({ page }) => {
    for (const size of ['10', '25', '50', '100']) {
      await page.getByTestId('bookings-page-size').click()
      await page.getByRole('option', { name: size, exact: true }).click()
      await expect(page.getByTestId('bookings-page-size')).toContainText(size)
      // Capped at the total, because a dataset smaller than the page size is not
      // a failure. Every branch in this assertion is a hint that the check
      // belongs somewhere the data is fixed and known.
      const total = 64
      await expect(page.locator('tr[data-testid^="bookings-row-"]')).toHaveCount(
        Math.min(Number(size), total),
      )
    }
  })

  /** owner: BookingsTable.test.tsx → "all four pagination controls move the window and disable at the edges" */
  test('pagination First/Last/Next/Previous navigate correctly', async ({ page }) => {
    const pageInfo = page.getByTestId('bookings-page-info')

    await page.getByRole('button', { name: 'Last page' }).click()
    await expect(page.getByRole('button', { name: 'Next page' })).toBeDisabled()

    await page.getByRole('button', { name: 'First page' }).click()
    await expect(page.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    await expect(pageInfo).toHaveText('Page 1 of 3')

    await page.getByRole('button', { name: 'Next page' }).click()
    await expect(pageInfo).toHaveText('Page 2 of 3')
    await page.getByRole('button', { name: 'Previous page' }).click()
    await expect(pageInfo).toHaveText('Page 1 of 3')
  })

  /** owner: BookingsTable.test.tsx → "the header checkbox selects the current page only" + "select-all appears only when more rows match than fit on the page" */
  test('select-all checkbox selects the page and offers the banner', async ({ page }) => {
    await page.getByTestId('bookings-select-page').click()
    await expect(page.getByTestId('bookings-select-all-banner')).toBeVisible()
    await page.getByRole('button', { name: 'Select all 64' }).click()
    await expect(page.getByTestId('bookings-select-all-active')).toBeVisible()
  })
})
