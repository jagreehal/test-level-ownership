import { afterAll, afterEach, beforeAll } from 'vitest'
// Renders each test's component and removes it before the next.
import 'vitest-browser-react'
// The production stylesheet, so visibility and layout match the app.
import './src/style.css'
import { worker } from './src/msw/browser'

// One MSW worker for the component tests. A test that needs an API answer adds
// its handler with `worker.use(...)`; it is removed after the test. Tests render
// components themselves and never import stories. See README → Where the claim lives.

beforeAll(() => worker.start({ onUnhandledRequest: 'bypass', quiet: true }))

afterEach(() => worker.resetHandlers())

afterAll(() => worker.stop())
