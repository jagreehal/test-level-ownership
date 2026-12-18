import type { Preview } from '@storybook/react-vite'
import { mswLoader } from 'msw-storybook-addon/csf3'
import { setupWorker } from 'msw/browser'
import { TooltipProvider } from '../src/components/ui/tooltip'
import '../src/style.css'

/**
 * Storybook applies these in the browser at localhost:6006 and through
 * addon-vitest. Component tests (.test.tsx) render components themselves and
 * never import stories, so they do not use these. See README → Where the claim lives.
 *
 * msw-storybook-addon v3 takes a worker factory rather than a module-scope
 * initialize() call. The worker starts with no initial handlers; a story lists
 * its handlers in `parameters.msw`, and the loader resets the worker and applies
 * them with `worker.use()` before each story.
 *
 * `key={storyId}` remounts the tree on every story change (and on Reload) so
 * Chat message state, table selection, and other local state do not leak between
 * catalogue entries.
 */
const preview: Preview = {
  parameters: {
    layout: 'padded',
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
    a11y: { test: 'todo' },
  },
  loaders: [
    mswLoader(async () => {
      const worker = setupWorker()
      await worker.start({ onUnhandledFrame: 'bypass' })
      return worker
    }),
  ],
  decorators: [
    (Story, { storyId }) => (
      <TooltipProvider>
        <div key={storyId} className="bg-background text-foreground">
          <Story />
        </div>
      </TooltipProvider>
    ),
  ],
}

export default preview
