import type { Page } from '@playwright/test'

/**
 * Page object for the bookings index.
 *
 * ## The rule this file exists to enforce
 *
 * A shared page object is an amplifier. Whatever goes in here becomes free to
 * call from every future index spec — travellers, invoices, agencies — so a
 * generic helper added once quietly authorises the same browser-level coverage
 * to be duplicated across every entity in the product. The cost never shows up
 * in the PR that adds the helper; it shows up in the fifth spec that calls it.
 *
 * So this object exposes LOCATORS and NAVIGATION, and deliberately does not
 * expose generic table mechanics.
 *
 * ### Never add here
 *
 * - `validateSorting()` / `toggleSortAndAssert()`
 *   → owned by BookingsTable.test.tsx → "sorting toggles both directions and reports it to assistive tech"
 * - `validateRowsPerPage()` / a loop over 10/25/50/100
 *   → owned by "changing the page size resizes the window"
 * - `validatePagination()` / first/prev/next/last walks
 *   → owned by "all four pagination controls move the window and disable at the edges"
 * - `selectAllAndAssertBanner()`
 *   → owned by "select-all appears only when more rows match than fit on the page"
 * - a retry loop around selection
 *   → that is a state-machine bug; fix it in src/lib/list-index.ts and prove it
 *     in tests/unit/list-index-state.story.test.ts
 *
 * If you find yourself wanting one of those, the behaviour already has an owner
 * one level down. See e2e/anti-patterns/ for what it looks like when it doesn't.
 */
export function bookingsIndexPage(page: Page) {
  return {
    /** Land directly on the index as a given viewer. */
    async goto(viewerId?: string) {
      const query = viewerId ? `?viewer=${encodeURIComponent(viewerId)}` : ''
      await page.goto(`/bookings${query}`)
    },

    /** Reach the index the way a user does, from the nav. */
    async gotoViaNav() {
      await page.getByRole('link', { name: 'Bookings' }).click()
      await page.waitForURL(/\/bookings/)
    },

    title: page.getByRole('heading', { name: 'Bookings', level: 1 }),
    scopeLabel: page.getByTestId('bookings-scope'),
    searchInput: page.getByLabel('Search bookings'),
    viewerSwitcher: page.getByTestId('viewer-switcher'),

    /** The page-level zero-row gate, distinct from the table's no-match state. */
    noDataState: page.getByTestId('bookings-no-data'),
    /** The table's own "nothing matched your search" state. */
    noMatchState: page.getByTestId('bookings-table-empty'),
    errorState: page.getByTestId('bookings-error'),

    table: page.getByTestId('bookings-table'),
    rows: page.locator('tr[data-testid^="bookings-row-"]'),
    totalCount: page.getByTestId('bookings-count'),

    /** A booking reference link — the entry point to the detail journey. */
    referenceLink: (reference: string) => page.getByRole('link', { name: reference }),

    async selectViewer(label: string) {
      await page.getByTestId('viewer-switcher').click()
      await page.getByRole('option', { name: label }).click()
    },

    async search(term: string) {
      await page.getByLabel('Search bookings').fill(term)
    },
  }
}

export type BookingsIndexPage = ReturnType<typeof bookingsIndexPage>
