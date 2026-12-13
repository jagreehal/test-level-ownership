import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PAGE_SIZE_OPTIONS, pageCount, type Booking, type SortKey } from '@/lib/bookings'
import {
  selectionCount,
  shouldOfferSelectAll,
  type ListIndexAction,
  type ListIndexState,
} from '@/lib/list-index'

/**
 * The shared index table. Generic over nothing — it renders bookings — but every
 * behaviour it owns (sorting, paging, page size, selection, empty, loading) is
 * behaviour every index page in a product shares.
 *
 * ## This component is the COMPONENT tier's territory
 *
 * Sort toggling, all four pagination controls, page-size changes, the select-all
 * banner and the empty state are proved in BookingsTable.stories.tsx and nowhere
 * else. They are states of one surface with no navigation, so the decision tree
 * in the README puts them here.
 *
 * A browser test that re-clicks these controls proves the same thing an order of
 * magnitude slower, and — worse — proves it once per entity, so the cost scales
 * with the number of index pages in the product rather than the number of tables.
 *
 * The component is fully prop-driven: it never fetches, never routes, and never
 * derives its own rows. `rows` is the current page, already scoped, filtered,
 * sorted and sliced by the pure helpers in src/lib/bookings.ts.
 */
export interface BookingsTableProps {
  /** The current page of rows, already scoped/filtered/sorted/sliced. */
  rows: Booking[]
  /** How many rows match the applied query across all pages. */
  totalMatching: number
  state: ListIndexState
  dispatch: (action: ListIndexAction) => void
  isLoading?: boolean
  /** Rendered instead of the table body when there are no matching rows. */
  emptyState?: React.ReactNode
  /** Rendering the traveller name as a link is the *page's* concern, not ours. */
  renderReference?: (booking: Booking) => React.ReactNode
}

const COLUMNS: { key: SortKey; label: string; sortable: true }[] = [
  { key: 'reference', label: 'Reference', sortable: true },
  { key: 'travellerName', label: 'Traveller', sortable: true },
  { key: 'destination', label: 'Destination', sortable: true },
  { key: 'costGbp', label: 'Cost', sortable: true },
  { key: 'createdAt', label: 'Created', sortable: true },
]

const STATUS_VARIANT = {
  confirmed: 'default',
  draft: 'secondary',
  cancelled: 'destructive',
} as const

export function BookingsTable({
  rows,
  totalMatching,
  state,
  dispatch,
  isLoading = false,
  emptyState,
  renderReference,
}: BookingsTableProps) {
  const idsOnPage = rows.map((row) => row.id)
  const selected = new Set(state.selectedIds)
  const isRowSelected = (id: string) => state.selectAllMatching || selected.has(id)
  const allOnPageSelected = idsOnPage.length > 0 && idsOnPage.every(isRowSelected)
  const lastPage = pageCount(totalMatching, state.pageSize)
  const offerSelectAll = shouldOfferSelectAll(state, idsOnPage, totalMatching)
  const chosenCount = selectionCount(state, totalMatching)

  if (isLoading) {
    return (
      <div data-testid="bookings-table-loading" className="text-muted-foreground p-8 text-sm">
        Loading bookings…
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <div data-testid="bookings-table-empty" className="p-8">
        {emptyState ?? <p className="text-muted-foreground text-sm">No bookings match.</p>}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3" data-testid="bookings-table">
      {offerSelectAll && (
        <div
          data-testid="bookings-select-all-banner"
          className="bg-muted flex items-center justify-between rounded-md px-3 py-2 text-sm"
        >
          <span>All {idsOnPage.length} on this page are selected.</span>
          <Button
            variant="link"
            size="sm"
            onPress={() => dispatch({ type: 'selectAllMatchingRequested' })}
          >
            Select all {totalMatching}
          </Button>
        </div>
      )}

      {state.selectAllMatching && (
        <div
          data-testid="bookings-select-all-active"
          className="bg-muted flex items-center justify-between rounded-md px-3 py-2 text-sm"
        >
          <span>All {totalMatching} matching bookings are selected.</span>
          <Button variant="link" size="sm" onPress={() => dispatch({ type: 'selectionCleared' })}>
            Clear selection
          </Button>
        </div>
      )}

      <table className="w-full text-sm">
        <caption className="sr-only">
          Bookings, {totalMatching} matching, {chosenCount} selected
        </caption>
        <thead>
          <tr className="border-b text-left">
            <th scope="col" className="w-10 p-2">
              <input
                type="checkbox"
                aria-label="Select all on this page"
                data-testid="bookings-select-page"
                checked={allOnPageSelected}
                disabled={state.selectAllMatching}
                onChange={() => dispatch({ type: 'pageSelectionToggled', idsOnPage })}
              />
            </th>
            {COLUMNS.map((column) => {
              const isSorted = state.sortKey === column.key
              return (
                <th
                  scope="col"
                  key={column.key}
                  className="p-2 font-medium"
                  // aria-sort is the accessible contract for a sortable column;
                  // asserted in the stories so it cannot regress silently.
                  aria-sort={
                    isSorted
                      ? state.sortDirection === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button
                    type="button"
                    className="hover:underline"
                    onClick={() => dispatch({ type: 'sortToggled', key: column.key })}
                  >
                    {column.label}
                    {isSorted && <span aria-hidden="true">{state.sortDirection === 'asc' ? ' ▲' : ' ▼'}</span>}
                  </button>
                </th>
              )
            })}
            <th scope="col" className="p-2 font-medium">
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((booking) => (
            <tr key={booking.id} data-testid={`bookings-row-${booking.id}`} className="border-b">
              <td className="p-2">
                <input
                  type="checkbox"
                  aria-label={`Select ${booking.reference}`}
                  checked={isRowSelected(booking.id)}
                  disabled={state.selectAllMatching}
                  onChange={() => dispatch({ type: 'rowToggled', id: booking.id })}
                />
              </td>
              <td className="p-2">{renderReference?.(booking) ?? booking.reference}</td>
              <td className="p-2">{booking.travellerName}</td>
              <td className="p-2">
                {booking.origin} → {booking.destination}
              </td>
              <td className="p-2">£{booking.costGbp}</td>
              <td className="p-2">{booking.createdAt.slice(0, 10)}</td>
              <td className="p-2">
                <Badge variant={STATUS_VARIANT[booking.status]}>{booking.status}</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <span data-testid="bookings-count">
          {totalMatching} {totalMatching === 1 ? 'booking' : 'bookings'}
        </span>

        <div className="flex items-center gap-2">
          <label htmlFor="bookings-page-size" className="text-muted-foreground">
            Rows per page
          </label>
          <Select
            selectedKey={String(state.pageSize)}
            onSelectionChange={(key) => {
              if (key == null) return
              dispatch({ type: 'pageSizeChanged', pageSize: Number(key) })
            }}
          >
            <SelectTrigger id="bookings-page-size" data-testid="bookings-page-size" className="h-8 w-20">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZE_OPTIONS.map((size) => (
                <SelectItem key={size} id={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <span data-testid="bookings-page-info">
            Page {state.page} of {lastPage}
          </span>
          <Button
            variant="outline"
            size="icon"
            aria-label="First page"
            isDisabled={state.page === 1}
            onPress={() => dispatch({ type: 'pageChanged', page: 1 })}
          >
            <ChevronsLeft className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous page"
            isDisabled={state.page === 1}
            onPress={() => dispatch({ type: 'pageChanged', page: state.page - 1 })}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next page"
            isDisabled={state.page >= lastPage}
            onPress={() => dispatch({ type: 'pageChanged', page: state.page + 1 })}
          >
            <ChevronRight className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Last page"
            isDisabled={state.page >= lastPage}
            onPress={() => dispatch({ type: 'pageChanged', page: lastPage })}
          >
            <ChevronsRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
