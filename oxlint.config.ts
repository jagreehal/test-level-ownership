import autoAntiSlop from 'auto-anti-slop'
import { defineConfig } from 'oxlint'

export default defineConfig({
  ...autoAntiSlop,
  plugins: [...autoAntiSlop.plugins, 'react', 'jsx-a11y'],
  // Generated files: the route tree (tsr) and the MSW service worker.
  ignorePatterns: [
    ...autoAntiSlop.ignorePatterns,
    'src/client/routeTree.gen.ts',
    'public/mockServiceWorker.js',
  ],
  rules: {
    ...autoAntiSlop.rules,
    'react/rules-of-hooks': 'error',
    'react/exhaustive-deps': 'error',
    'jsx-a11y/alt-text': 'error',
  },
  overrides: [
    ...autoAntiSlop.overrides,
    {
      // Test data is for stories and tests. The app never imports it.
      files: ['src/**'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            patterns: [
              {
                group: ['**/*.test-data', '**/*.test-data.ts'],
                message: 'Test data is for stories and tests only. Move what the app needs into the component or lib/.',
              },
            ],
          },
        ],
      },
    },
    {
      files: ['src/**/*.test.tsx', 'src/**/*.stories.tsx', 'src/**/*.test-data.ts'],
      rules: { 'no-restricted-imports': 'off' },
    },
  ],
})
