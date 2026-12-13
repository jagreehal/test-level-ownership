import { RouterProvider } from '@tanstack/react-router'
import { createRoot } from 'react-dom/client'
import { getRouter } from './router'
import '../style.css'

/**
 * Opt-in browser mocking. Run `VITE_MSW=true pnpm dev` to drive the whole app
 * from the MSW handlers (no Ollama / no API key needed) — handy for demos and
 * for working on the UI offline. Without the flag, the app talks to the real
 * Hono `/api/chat` and `/api/bookings` endpoints.
 */
async function enableMocking() {
  if (import.meta.env.VITE_MSW !== 'true') return
  const { worker } = await import('../msw/browser')
  await worker.start({ onUnhandledFrame: 'bypass' })
}

enableMocking().then(() => {
  createRoot(document.getElementById('root')!).render(<RouterProvider router={getRouter()} />)
})
