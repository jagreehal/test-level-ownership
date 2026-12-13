import { expect, test } from '@playwright/test'
import { story } from 'executable-stories-playwright'
import { expectNoSeriousA11yViolations } from '../a11y'
import { travellersIndexPage } from '../pages/travellers-index.page'

/**
 * EXECUTABLE STORY TIER — travellers journeys. **Nothing is replaced.**
 *
 * Real browser, real router, real /api/travellers, real store. Same reason as
 * bookings: a scope assertion made against a mock proves the mock.
 *
 * ## Why this file exists
 *
 * A second index page that adds **no** sort / page / select browser tests. Those
 * stay owned by BookingsTable.test.tsx. This file proves only what needs a
 * browser: tenant scope end to end, the zero-row gate, and nav that keeps
 * `?viewer=`.
 *
 * ## What is deliberately absent
 *
 * No sort clicks. No pagination walks. No page-size loops. No select-all.
 * Adding those here would be the failure mode the anti-patterns folder demos.
 */
test.describe('Travellers journeys', () => {
  test('an admin sees every traveller', async ({ page }, testInfo) => {
    story.init(testInfo, { ticket: 'ENG-301', tags: ['e2e', 'travellers', 'scope'] })
    const travellers = travellersIndexPage(page)

    story.given('an admin viewer')
    await travellers.goto('admin-root')

    story.then('all five seeded travellers are counted')
    await expect(travellers.totalCount).toHaveText('5 travellers')
    await expect(travellers.scopeLabel).toHaveText('Viewing as admin · all agencies')

    await expectNoSeriousA11yViolations(page, testInfo, 'travellers-index')
  })

  test('an agent sees only their own agency’s travellers', async ({ page }, testInfo) => {
    story.init(testInfo, { ticket: 'ENG-302', tags: ['e2e', 'travellers', 'scope'] })
    const travellers = travellersIndexPage(page)

    story.given('the agency-north agent')
    await travellers.goto('agent-north')
    await expect(travellers.totalCount).toHaveText('3 travellers')

    story.when('the viewer is switched to agency-south')
    await travellers.selectViewer('Agent · agency-south')

    story.then('the count is this agency’s own share — 3 vs 2 skew is deliberate')
    await expect(travellers.totalCount).toHaveText('2 travellers')
    await expect(travellers.scopeLabel).toHaveText('Viewing as agent · agency-south')
  })

  test('a tenant with no travellers gets the onboarding empty state', async ({
    page,
  }, testInfo) => {
    story.init(testInfo, { ticket: 'ENG-303', tags: ['e2e', 'travellers', 'empty-state'] })
    const travellers = travellersIndexPage(page)

    story.given('an agent whose agency has no travellers')
    await travellers.goto('agent-empty')

    story.then('the page renders its zero-row branch, not an empty table')
    await expect(travellers.noDataState).toBeVisible()
    await expect(travellers.searchInput).toBeHidden()
    await expect(travellers.table).toBeHidden()
  })

  test('nav between bookings and travellers keeps the viewer', async ({ page }, testInfo) => {
    story.init(testInfo, { ticket: 'ENG-304', tags: ['e2e', 'travellers', 'navigation'] })
    const travellers = travellersIndexPage(page)

    story.given('the agency-north agent on bookings')
    await page.goto('/bookings?viewer=agent-north')

    story.when('they open Travellers from the nav')
    await travellers.gotoViaNav()

    story.then('viewer context survives and the scoped list loads')
    await expect(page).toHaveURL(/viewer=agent-north/)
    await expect(travellers.totalCount).toHaveText('3 travellers')

    story.and('Bookings nav returns with the same viewer')
    await page.getByRole('link', { name: 'Bookings' }).click()
    await page.waitForURL(/\/bookings/)
    await expect(page).toHaveURL(/viewer=agent-north/)
  })
})
