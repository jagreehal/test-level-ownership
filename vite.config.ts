import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig, type PluginOption } from 'vite'

/**
 * Dev-only plugin that mounts the Hono API as connect middleware, so a single
 * `vite` process serves the React SPA *and* `/api/*` on one origin (port 5173).
 * Prod uses src/server/node.ts. The API is lazy-imported so the AI SDK only
 * loads when the dev server actually starts.
 */
function honoApi(): PluginOption {
  return {
    name: 'hono-api-dev',
    async configureServer(server) {
      const { getRequestListener } = await import('@hono/node-server')
      const { default: api } = await import('./src/server/api')
      const listener = getRequestListener(api.fetch)
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/api')) return next()
        listener(req, res)
      })
    },
  }
}

export default defineConfig({
  plugins: [
    // Must precede the React plugin — it codegens src/client/routeTree.gen.ts
    // from src/client/routes/** and rewrites route files for code splitting.
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    tailwindcss(),
    honoApi(),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { port: 5173 },
  preview: { port: 5173 },
})
