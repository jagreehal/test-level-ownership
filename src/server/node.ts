import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import api from './api'

// Production server: the Hono API + the built SPA from dist/. Run `pnpm build`
// then `pnpm start`. (Dev uses the vite middleware in vite.config.ts instead.)
const app = new Hono()
app.route('/', api)
app.use('/*', serveStatic({ root: './dist' }))
// SPA fallback for client-side routes.
app.get('*', serveStatic({ path: './dist/index.html' }))

const port = Number(process.env.PORT ?? 5173)
serve({ fetch: app.fetch, port })
console.log(`▶ http://localhost:${port}`)
