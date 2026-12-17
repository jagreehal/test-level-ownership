import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

/** Browser MSW worker, for the dev app (opt-in) and the component tests. A test adds its handlers with `worker.use(...)`. */
export const worker = setupWorker(...handlers)
