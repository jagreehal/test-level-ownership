import type { Page } from '@playwright/test'

/**
 * Page object for the travellers index.
 *
 * Locators and navigation ONLY. Never add sort / page-size / pagination /
 * select-all helpers — those are owned by BookingsTable.test.tsx. A shared
 * helper here would quietly authorise the same browser coverage on every entity.
 *
 * ### Never add here
 *
 * - `validateSorting()` / `toggleSortAndAssert()`
 * - `validateRowsPerPage()` / loops over 10/25/50/100
 * - `validatePagination()` / first/prev/next/last walks
 * - `selectAllAndAssertBanner()`
 *
 * See e2e/anti-patterns/ for what it looks like when those land in the browser.
 */
export function travellersIndexPage(page: Page) {
  return {
    async goto(viewerId?: string) {
      const query = viewerId ? `?viewer=${encodeURIComponent(viewerId)}` : ''
      await page.goto(`/travellers${query}`)
    },

    async gotoViaNav() {
      await page.getByRole('link', { name: 'Travellers' }).click()
      await page.waitForURL(/\/travellers/)
    },

    title: page.getByRole('heading', { name: 'Travellers', level: 1 }),
    scopeLabel: page.getByTestId('travellers-scope'),
    searchInput: page.getByLabel('Search travellers'),
    noDataState: page.getByTestId('travellers-no-data'),
    table: page.getByTestId('travellers-table'),
    rows: page.locator('tr[data-testid^="travellers-row-"]'),
    totalCount: page.getByTestId('travellers-count'),

    async selectViewer(label: string) {
      await page.getByTestId('viewer-switcher').click()
      await page.getByRole('option', { name: label }).click()
    },
  }
}

export type TravellersIndexPage = ReturnType<typeof travellersIndexPage>
