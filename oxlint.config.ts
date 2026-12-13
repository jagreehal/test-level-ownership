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
})
