import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useReducer } from 'react'
import { Input } from '@/components/ui/input'
import { paginate } from '@/lib/bookings'
import { initialListIndexState, listIndexReducer } from '@/lib/list-index'
import { filterTravellers, sortTravellers, visibleTo, type TravellerSortKey } from '@/lib/travellers'
import { fetchTravellers } from '../travellers-client'
import { TravellersTable } from '../components/TravellersTable'
import { ViewerSwitcher } from '../ViewerSwitcher'

export const SEARCH_DEBOUNCE_MS = 250

/**
 * Travellers index — a second entity that reuses list-index and deliberately
 * does NOT get its own browser table-mechanics suite.
 *
 * Sort / page / select stay owned by BookingsTable.stories.tsx. Executable
 * stories for this route prove only what needs a browser: viewer scope end to
 * end, the zero-row gate, and nav that keeps `?viewer=`.
 */
export const Route = createFileRoute('/travellers/')({
  loaderDeps: ({ search: { viewer } }) => ({ viewer }),
  loader: ({ deps: { viewer } }) => fetchTravellers(viewer),
  component: TravellersIndex,
  pendingComponent: () => (
    <p data-testid="travellers-loading" className="text-muted-foreground text-sm">
      Loading travellers…
    </p>
  ),
  errorComponent: ({ error }) => (
    <p data-testid="travellers-error" className="text-destructive text-sm">
      {error instanceof Error ? error.message : String(error)}
    </p>
  ),
})

function TravellersIndex() {
  const { viewer: loadedViewer, travellers } = Route.useLoaderData()
  const { q } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })

  const [state, dispatch] = useReducer(
    listIndexReducer,
    initialListIndexState({
      searchInput: q,
      appliedQuery: q,
      sortKey: 'name',
      sortDirection: 'asc',
    }),
  )

  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch({ type: 'searchSettled', value: state.searchInput })
      navigate({
        search: (prev) => ({ ...prev, q: state.searchInput }),
        replace: true,
      })
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [state.searchInput, navigate])

  /**
   * Belt-and-braces for rendering only. Server `listTravellers` is enforcement —
   * never treat this client re-filter as a security boundary.
   */
  const scoped = useMemo(() => visibleTo(travellers, loadedViewer), [travellers, loadedViewer])
  const matching = useMemo(
    () =>
      sortTravellers(
        filterTravellers(scoped, state.appliedQuery),
        state.sortKey as TravellerSortKey,
        state.sortDirection,
      ),
    [scoped, state.appliedQuery, state.sortKey, state.sortDirection],
  )
  const rows = paginate(matching, state.page, state.pageSize)
  const hasNoData = scoped.length === 0

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Travellers</h1>
          <p className="text-muted-foreground text-sm" data-testid="travellers-scope">
            Viewing as {loadedViewer.role}
            {loadedViewer.agencyId ? ` · ${loadedViewer.agencyId}` : ' · all agencies'}
          </p>
        </div>
        <ViewerSwitcher />
      </header>

      {hasNoData ? (
        <div data-testid="travellers-no-data" className="rounded-md border p-8 text-center">
          <h2 className="font-medium">No travellers yet</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Travellers belonging to this agency will appear here.
          </p>
        </div>
      ) : (
        <>
          <Input
            type="search"
            aria-label="Search travellers"
            placeholder="Search by name or agency…"
            value={state.searchInput}
            onChange={(event) =>
              dispatch({ type: 'searchInputChanged', value: event.currentTarget.value })
            }
            className="max-w-sm"
          />
          <TravellersTable
            rows={rows}
            totalMatching={matching.length}
            state={state}
            dispatch={dispatch}
            emptyState={
              <p className="text-muted-foreground text-sm">
                No travellers match “{state.appliedQuery}”.
              </p>
            }
          />
        </>
      )}
    </section>
  )
}
