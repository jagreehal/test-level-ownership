import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

// COMPONENT TIER smoke check. Renders every story, running its `play` to reach
// the state, in a real Chromium via Playwright. Stories carry no assertions; the
// claims run in vitest.component.config.ts. Kept separate from vitest.config.ts
// so the fast node tiers (`pnpm test`) don't need a browser.
//   pnpm test:storybook
//
// Storybook 10.3+ auto-applies the preview annotations (TooltipProvider, MSW),
// so no setup file is needed.
export default defineConfig({
  plugins: [storybookTest({ configDir: '.storybook' })],
  test: {
    name: 'storybook',
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
    },
  },
})
