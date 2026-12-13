import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

// COMPONENT TIER runner. Runs every story (smoke render + play functions) in a
// real Chromium via Playwright. Kept separate from vitest.config.ts so the
// fast node tiers (`pnpm test`) don't need a browser.
//   pnpm test:component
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
