import { useReducer } from 'react'
import {
  filterBookings,
  paginate,
  sortBookings,
  type Booking,
  type SortKey,
} from '@/lib/bookings'
import { initialListIndexState, listIndexReducer, type ListIndexState } from '@/lib/list-index'
import { BookingsTable } from './BookingsTable'

/**
 * Stateful harness driving the real reducer, so both the catalogue and the
 * component tests exercise real transitions rather than posed props.
 *
 * It lives in its own file because two audiences need it: BookingsTable.stories
 * renders the states a person browses, and BookingsTable.test drives the
 * mechanics nobody browses. Defining it in the stories file would make the test
 * file import the catalogue to reach a helper, per README → Where the claim lives.
 */
export function TableHarness({
  data,
  initial,
  isLoading,
  emptyState,
}: {
  data: Booking[]
  initial?: Partial<ListIndexState>
  isLoading?: boolean
  emptyState?: React.ReactNode
}) {
  const [state, dispatch] = useReducer(listIndexReducer, initialListIndexState(initial))
  const matching = sortBookings(
    filterBookings(data, state.appliedQuery),
    state.sortKey as SortKey,
    state.sortDirection,
  )
  const rows = paginate(matching, state.page, state.pageSize)
  return (
    <BookingsTable
      rows={rows}
      totalMatching={matching.length}
      state={state}
      dispatch={dispatch}
      isLoading={isLoading}
      emptyState={emptyState}
    />
  )
}

/** Sorted by reference so row order is predictable. */
export const SORTED_BY_REFERENCE: Partial<ListIndexState> = {
  sortKey: 'reference',
  sortDirection: 'asc',
  pageSize: 10,
}
