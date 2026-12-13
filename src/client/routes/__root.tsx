import { createRootRoute, Link, Outlet, useSearch } from '@tanstack/react-router'
import { z } from 'zod'
import { TooltipProvider } from '@/components/ui/tooltip'

/**
 * The app shell.
 *
 * `viewer` is declared here rather than on the bookings routes so it is a
 * *global* search param: every route inherits it, and `<Link>` calls that spread
 * `prev` carry it across navigation for free. That is what lets an executable
 * story land on `/bookings?viewer=agent-south` and assert tenant scope without
 * driving a login journey it does not own.
 *
 * Zod v4 implements Standard Schema, so the schema is passed straight to
 * `validateSearch` — no `zodValidator()` wrapper, and `.catch()` (not
 * `fallback()`) supplies the default. A junk `?viewer=` value therefore degrades
 * to the default instead of throwing, which keeps a stale bookmark from
 * rendering an error page.
 */
const rootSearchSchema = z.object({
  viewer: z.string().default('admin-root').catch('admin-root'),
})

export const Route = createRootRoute({
  validateSearch: rootSearchSchema,
  component: RootLayout,
})

function Nav() {
  // strict: false — this component renders under every route, so it reads the
  // loose union rather than pinning itself to one route's search shape.
  const { viewer } = useSearch({ strict: false })
  const links = [
    { to: '/', label: 'Concierge' },
    { to: '/bookings', label: 'Bookings' },
    { to: '/travellers', label: 'Travellers' },
  ] as const

  return (
    <nav className="flex gap-4 text-sm" aria-label="Main">
      {links.map((link) => (
        <Link
          key={link.to}
          to={link.to}
          search={{ viewer }}
          activeOptions={{ exact: link.to === '/' }}
          activeProps={{ className: 'font-medium underline' }}
          inactiveProps={{ className: 'text-muted-foreground hover:underline' }}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  )
}

function RootLayout() {
  return (
    <TooltipProvider>
      <div className="bg-background text-foreground flex min-h-dvh flex-col">
        <header className="border-b">
          <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 py-6">
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-semibold tracking-tight">TripMate Test Level Ownership</h1>
              <p className="text-muted-foreground text-sm">
                An AI travel concierge used to teach routed agents, component states, list
                mechanics, and browser journeys.
              </p>
            </div>
            <Nav />
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6">
          <Outlet />
        </main>
      </div>
    </TooltipProvider>
  )
}
