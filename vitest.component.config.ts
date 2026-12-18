import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { playwright } from '@vitest/browser-playwright'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// COMPONENT TIER — the claims that live in .test.tsx files.
//
// Same Chromium and the same Playwright provider as vitest.storybook.config.ts.
// This project runs every claim; the storybook project only renders each story.
// README → Where the claim lives explains which claim goes where.
//   pnpm test:component
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // Pre-bundle fast-check, or Vite discovers it mid-run and reloads the browser.
  optimizeDeps: { include: ['fast-check'] },
  test: {
    // Its own file and its own name. Nesting browser mode inside an inline
    // `projects: [...]` array leaves the tests in the forks pool, which fails
    // with "vitest/browser can be imported only inside the Browser Mode".
    name: 'component',
    include: ['src/**/*.test.tsx'],
    setupFiles: ['./vitest.component.setup.ts'],
    // Spies (URL.createObjectURL, anchor clicks) must not reach the next test.
    restoreMocks: true,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
    },
  },
})
