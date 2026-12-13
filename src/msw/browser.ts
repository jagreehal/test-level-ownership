import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

/** Browser MSW worker — used by the dev app (opt-in) and Storybook. */
export const worker = setupWorker(...handlers)
