import { createRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'

/**
 * The router factory. A factory rather than a module-level singleton so tests can
 * build a fresh, isolated router per case instead of sharing navigation state.
 */
export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: 'intent',
    // 0 — always refetch on navigation. This app's whole point is that the row
    // set depends on who is looking, and a stale-served list across a viewer
    // switch would be a scope leak wearing a cache's clothing.
    defaultPreloadStaleTime: 0,
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
