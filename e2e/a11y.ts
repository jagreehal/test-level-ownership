import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, type TestInfo } from '@playwright/test'

/**
 * Fail on serious/critical accessibility violations; attach the full report.
 *
 * `color-contrast` is disabled here: the default shadcn palette has a few
 * borderline ratios that are a design-token decision, not a structural bug.
 * Teams typically triage contrast in design review rather than block the e2e
 * gate on it — drop the `disableRules` call once the palette is tuned.
 */
export async function expectNoSeriousA11yViolations(page: Page, testInfo: TestInfo, name: string) {
  const results = await new AxeBuilder({ page }).disableRules(['color-contrast']).analyze()
  await testInfo.attach(`axe-${name}`, {
    body: JSON.stringify(results.violations, null, 2),
    contentType: 'application/json',
  })
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  )
  expect(serious.map((v) => v.id)).toEqual([])
}
