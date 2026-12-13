import type { Preview } from '@storybook/react-vite'
import { mswLoader } from 'msw-storybook-addon/csf3'
import { setupWorker } from 'msw/browser'
import { TooltipProvider } from '../src/components/ui/tooltip'
import '../src/style.css'

/**
 * These annotations serve two runners. Storybook applies them in the browser at
 * localhost:6006 and through addon-vitest, and vitest.component.setup.ts feeds
 * the same module to setProjectAnnotations so composed stories in .test.tsx get
 * the identical decorators, loader and stylesheet. See README → Where the claim lives.
 *
 * msw-storybook-addon v3 takes a worker factory rather than a module-scope
 * initialize() call. Stories still declare handlers via
 * `parameters.msw.handlers`, and the loader applies them per story.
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
