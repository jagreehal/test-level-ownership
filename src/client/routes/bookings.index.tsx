import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useReducer } from 'react'
import { Input } from '@/components/ui/input'
import { filterBookings, paginate, sortBookings, visibleTo, type SortKey } from '@/lib/bookings'
import { initialListIndexState, listIndexReducer } from '@/lib/list-index'
import { fetchBookings } from '../bookings-client'
import { BookingsTable } from '../components/BookingsTable'
import { ViewerSwitcher } from '../ViewerSwitcher'

export const SEARCH_DEBOUNCE_MS = 250

/**
 * The Bookings index page.
 *
 * ## What this route owns, and what it borrows
 *
 * Borrowed and deliberately NOT re-tested here:
 *  - everything BookingsTable does — sorting, paging, page size, selection —
 *    owned by BookingsTable.stories.tsx
 *  - everything src/lib/bookings.ts does — scope, filter, sort, slice — owned by
 *    tests/unit/bookings-list.story.test.ts
 *  - every state transition — owned by tests/unit/list-index-state.story.test.ts
 *
 * Owned here, and therefore by the EXECUTABLE STORY tier:
 *  - which rows a given viewer is served, end to end through the real API
 *  - the zero-row gate: an empty tenant gets an onboarding state instead of a
 *    toolbar and a table
 *  - search wiring and the URL round-trip (`?q=`); debounce invariants live in
 *    list-index unit tests, not here
 *  - navigation into a booking's detail page
 *
 * The row data is loaded by the route `loader`, keyed on `viewer` via
 * `loaderDeps`, so switching viewer refetches and the loading state is the
 * router's `pendingComponent` rather than hand-rolled `useState` bookkeeping.
 */
export const Route = createFileRoute('/bookings/')({
  // Only `viewer` affects the request. `q` filters client-side, so including it
  // here would refetch on every keystroke for no benefit.
  loaderDeps: ({ search: { viewer } }) => ({ viewer }),
  loader: ({ deps: { viewer } }) => fetchBookings(viewer),
  component: BookingsIndex,
  pendingComponent: () => (
    <p data-testid="bookings-loading" className="text-muted-foreground text-sm">
      Loading bookings…
    </p>
  ),
  errorComponent: ({ error }) => (
    <p data-testid="bookings-error" className="text-destructive text-sm">
      {error instanceof Error ? error.message : String(error)}
    </p>
  ),
})

function BookingsIndex() {
  const { viewer: loadedViewer, bookings } = Route.useLoaderData()
  const { q } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })

  const [state, dispatch] = useReducer(
    listIndexReducer,
    initialListIndexState({ searchInput: q, appliedQuery: q }),
  )

  /**
   * The debounce. `searchSettled` carries the value that settled, and the reducer
   * no-ops when that value is already applied — which is what stops a late-firing
   * timer from wiping a selection the user has since made. The guard lives in the
   * reducer, not here, so it is provable without a timer.
   */
  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch({ type: 'searchSettled', value: state.searchInput })
      navigate({
        search: (prev) => ({ ...prev, q: state.searchInput }),
        // replace, so typing does not stack one history entry per keystroke.
        replace: true,
      })
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [state.searchInput, navigate])

  /**
   * Belt-and-braces for rendering only. Server `listBookings` is enforcement —
   * never treat this client re-filter as a security boundary.
   */
  const scoped = useMemo(() => visibleTo(bookings, loadedViewer), [bookings, loadedViewer])
  const matching = useMemo(
    () =>
      sortBookings(
        filterBookings(scoped, state.appliedQuery),
        state.sortKey as SortKey,
        state.sortDirection,
      ),
    [scoped, state.appliedQuery, state.sortKey, state.sortDirection],
  )
  const rows = paginate(matching, state.page, state.pageSize)

  /**
   * The zero-row gate — a different *branch of the page*, not the table's empty
   * state. It keys off the unfiltered scoped rows so that "this tenant has no
   * bookings" stays distinguishable from "your search matched nothing".
   */
  const hasNoData = scoped.length === 0

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Bookings</h1>
          <p className="text-muted-foreground text-sm" data-testid="bookings-scope">
            Viewing as {loadedViewer.role}
            {loadedViewer.agencyId ? ` · ${loadedViewer.agencyId}` : ' · all agencies'}
          </p>
        </div>
        <ViewerSwitcher />
      </header>

      {hasNoData ? (
        <div data-testid="bookings-no-data" className="rounded-md border p-8 text-center">
          <h2 className="font-medium">No bookings yet</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Bookings made by this agency will appear here.
          </p>
        </div>
      ) : (
        <>
          <Input
            type="search"
            aria-label="Search bookings"
            placeholder="Search by reference, traveller, or city…"
            value={state.searchInput}
            onChange={(event) =>
              dispatch({ type: 'searchInputChanged', value: event.currentTarget.value })
            }
            className="max-w-sm"
          />
          <BookingsTable
            rows={rows}
            totalMatching={matching.length}
            state={state}
            dispatch={dispatch}
            emptyState={
              <p className="text-muted-foreground text-sm">
                No bookings match “{state.appliedQuery}”.
              </p>
            }
            renderReference={(booking) => (
              <Link
                to="/bookings/$bookingId"
                params={{ bookingId: booking.id }}
                // Spreading prev keeps ?viewer= (and ?q=) across the hop, so
                // coming back lands on the same filtered list.
                search={(prev) => prev}
                className="font-medium hover:underline"
              >
                {booking.reference}
              </Link>
            )}
          />
        </>
      )}
    </section>
  )
}
