import { expect, test } from '@playwright/test'
import { story } from 'executable-stories-playwright'
import { expectNoSeriousA11yViolations } from '../a11y'
import { bookingsIndexPage } from '../pages/bookings-index.page'

/**
 * EXECUTABLE STORY TIER — the bookings journeys. **Nothing is replaced.**
 *
 * ## What is real when these run
 *
 * Browser, router, app code, HTTP, the Hono handler and the store: all real.
 * There is no `page.route` in this file and no MSW. That is why it lives in
 * `e2e/full/` rather than beside the chat specs, which replace the model
 * boundary and therefore stop being end to end at that seam.
 *
 * A test is end to end up to the first seam where something real was swapped
 * out. These reach the end. Seeding is not a swap: deterministic seed data
 * sets the state of the real store rather than standing in for it.
 *
 * ## Why every test in this file needs a browser
 *
 * Each one crosses something no lower level can reach:
 *
 *  - **Viewer scope end to end.** The row set is decided by the server, carried
 *    over HTTP, and rendered by the page. A story can render a table with rows;
 *    it cannot prove that agency-south's agent is served agency-south's rows.
 *  - **The zero-row gate.** An empty tenant renders a different *branch of the
 *    page* — no toolbar, no table — which only exists once real data arrives.
 *  - **Search wiring and URL round-trip.** The reducer owns debounce invariants
 *    (see tests/unit/list-index-state.story.test.ts); this proves the input is
 *    connected, filters rows, and survives reload via `?q=`.
 *  - **Navigation.** Index → detail → back, with the URL and the viewer context
 *    surviving the trip.
 *  - **Fail-closed deep links.** Deep-linking a booking outside your scope must
 *    not render, even though the index would happily have shown it to an admin.
 *
 * ## What is deliberately absent
 *
 * No sort clicks. No pagination walks. No page-size loops. No select-all
 * assertions. Those are states of one surface with no navigation, so
 * BookingsTable.test.tsx owns them — see e2e/anti-patterns/ for the version of
 * this file that gets it wrong, and why it costs more every time an entity is
 * added.
 *
 * The API is NOT mocked here: /api/bookings is served by the real Hono handler
 * with deterministic seed data, so the scope assertions are worth something. A
 * mocked scope assertion proves the mock, which is the failure mode this whole
 * file exists to avoid. Only the model boundary (/api/chat) needs replacing in
 * this repo, and this surface never touches it.
 */
test.describe('Bookings journeys', () => {
  test('an admin sees every agency, and the scope label says so', async ({ page }, testInfo) => {
    story.init(testInfo, { ticket: 'ENG-201', tags: ['e2e', 'bookings', 'scope'] })
    const bookings = bookingsIndexPage(page)

    story.given('an admin viewer')
    await bookings.goto('admin-root')

    story.when('the bookings index loads')
    await expect(bookings.title).toBeVisible()

    story.then('all 64 seeded bookings are counted and the scope is stated')
    await expect(bookings.totalCount).toHaveText('64 bookings')
    await expect(bookings.scopeLabel).toHaveText('Viewing as admin · all agencies')

    await expectNoSeriousA11yViolations(page, testInfo, 'bookings-index')
  })

  test('an agent sees only their own agency', async ({ page }, testInfo) => {
    story.init(testInfo, { ticket: 'ENG-202', tags: ['e2e', 'bookings', 'scope'] })
    const bookings = bookingsIndexPage(page)

    story.given('the agency-north agent')
    await bookings.goto('agent-north')
    await expect(bookings.scopeLabel).toHaveText('Viewing as agent · agency-north')
    await expect(bookings.totalCount).toHaveText('39 bookings')
    const northFirstReference = await bookings.rows.first().getByRole('link').textContent()

    story.when('the viewer is switched to the agency-south agent')
    await bookings.selectViewer('Agent · agency-south')

    story.then('the scope label changes')
    await expect(bookings.scopeLabel).toHaveText('Viewing as agent · agency-south')

    story.and('the row count changes to this agency’s own share')
    // The seed splits 39/25 on purpose. An even split would make this assertion
    // vacuous — it would pass with the scope filter disabled. The skew is itself
    // guarded in tests/unit/bookings-list.story.test.ts.
    await expect(bookings.totalCount).toHaveText('25 bookings')

    story.and('and the rows are disjoint, not merely fewer')
    await expect(bookings.rows.first().getByRole('link')).not.toHaveText(
      northFirstReference ?? '',
    )

    story.and('the two agencies together account for all 64 seeded bookings')
    await bookings.selectViewer('Admin (all agencies)')
    await expect(bookings.totalCount).toHaveText('64 bookings')
  })

  test('a traveller sees only their own bookings', async ({ page }, testInfo) => {
    story.init(testInfo, { ticket: 'ENG-203', tags: ['e2e', 'bookings', 'scope'] })
    const bookings = bookingsIndexPage(page)

    story.given('a traveller viewer')
    await bookings.goto('traveller-ada')

    story.when('the index loads')
    story.then('every visible row belongs to that traveller')
    await expect(bookings.scopeLabel).toHaveText('Viewing as traveller · agency-north')
    for (const row of await bookings.rows.all()) {
      await expect(row).toContainText('Ada Okonkwo')
    }
  })

  test('a tenant with no bookings gets the onboarding empty state, not an empty table', async ({
    page,
  }, testInfo) => {
    story.init(testInfo, { ticket: 'ENG-204', tags: ['e2e', 'bookings', 'empty-state'] })
    const bookings = bookingsIndexPage(page)

    story.given('an agent whose agency has never made a booking')
    await bookings.goto('agent-empty')

    story.then('the page renders its zero-row branch')
    await expect(bookings.noDataState).toBeVisible()
    await expect(bookings.noDataState).toContainText('No bookings yet')

    story.and('the toolbar and the table are absent entirely — this is not the table’s empty state')
    await expect(bookings.searchInput).toBeHidden()
    await expect(bookings.table).toBeHidden()
  })

  test('search filters the list and survives a reload via the URL', async ({ page }, testInfo) => {
    story.init(testInfo, { ticket: 'ENG-205', tags: ['e2e', 'bookings', 'search'] })
    const bookings = bookingsIndexPage(page)

    story.given('the admin view of all 64 bookings')
    await bookings.goto('admin-root')
    await expect(bookings.totalCount).toHaveText('64 bookings')

    story.when('the user searches for a destination')
    await bookings.search('Porto')

    story.then('the query is applied and the list narrows')
    await expect(bookings.totalCount).not.toHaveText('64 bookings')
    for (const row of await bookings.rows.all()) {
      await expect(row).toContainText('Porto')
    }

    story.and('the query is in the URL, so a reload restores the same view')
    await expect(page).toHaveURL(/[?&]q=Porto/)
    await page.reload()
    await expect(bookings.searchInput).toHaveValue('Porto')

    story.and('a query matching nothing shows the table’s no-match state, not the onboarding one')
    await bookings.search('zzz-no-such-booking')
    await expect(bookings.noMatchState).toBeVisible()
    await expect(bookings.noDataState).toBeHidden()
  })

  test('a booking reference navigates to its detail page and back', async ({ page }, testInfo) => {
    story.init(testInfo, { ticket: 'ENG-206', tags: ['e2e', 'bookings', 'navigation'] })
    const bookings = bookingsIndexPage(page)

    story.given('the agency-north agent on the index, reached through the nav')
    await page.goto('/?viewer=agent-north')
    await bookings.gotoViaNav()

    story.when('the first booking reference is clicked')
    const reference = (await bookings.rows.first().getByRole('link').textContent()) ?? ''
    await bookings.rows.first().getByRole('link').click()

    story.then('the detail page for that booking opens')
    await page.waitForURL(/\/bookings\/bkg-\d+/)
    await expect(page.getByTestId('booking-detail')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1, name: reference })).toBeVisible()

    story.and('going back returns to the index')
    await page.getByRole('link', { name: 'Back to bookings' }).click()
    await page.waitForURL(/\/bookings(\?|$)/)
    await expect(bookings.title).toBeVisible()
  })

  test('deep-linking a booking outside your scope fails closed', async ({ page }, testInfo) => {
    story.init(testInfo, { ticket: 'ENG-207', tags: ['e2e', 'bookings', 'security'] })
    const bookings = bookingsIndexPage(page)

    story.given('a booking that belongs to agency-north')
    await bookings.goto('agent-north')
    const href = await bookings.rows.first().getByRole('link').getAttribute('href')
    // The link already carries ?viewer=agent-north, so take the path and rebuild
    // the query rather than appending a second one.
    const bookingPath = new URL(href ?? '', 'http://localhost').pathname

    story.when('the agency-south agent deep-links straight to it')
    await page.goto(`${bookingPath}?viewer=agent-south`)

    story.then('the page refuses to render it rather than trusting the URL')
    await expect(page.getByTestId('booking-not-found')).toBeVisible()
    await expect(page.getByTestId('booking-detail')).toBeHidden()
  })
})
