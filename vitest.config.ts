import { defineConfig } from 'vitest/config'

// Unit + integration tiers run in Node (no DOM). The component tier runs in
// Vitest browser mode, and the journey tier in Playwright — see README "The four levels".
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.story.test.ts'],
    env: { NODE_ENV: 'test' },
    reporters: [
      'default',
      [
        'executable-stories-vitest/reporter',
        {
          formats: ['html', 'markdown'],
          outputDir: 'docs',
          outputName: 'unit-integration-stories',
          output: { mode: 'aggregated' },
          html: {
            title: 'Test Level Ownership — Unit & Integration Stories',
            darkMode: true,
            searchable: true,
          },
        },
      ],
    ],
  },
})
