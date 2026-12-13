/**
 * List-index state machine — search, sort, pagination and row selection for an
 * index page. Pure reducer, no DOM, no timers. UNIT tier owns it.
 *
 * ## Why this is a reducer and not a pile of useState calls
 *
 * The interesting bugs on an index page are *interaction* bugs: a debounced
 * search settling after the user has already ticked a row, a page-size change
 * silently dropping a selection, a sort click resetting to page 1 when it
 * shouldn't. Those are state transitions. Expressed as a reducer they are
 * provable in milliseconds at the unit tier. Expressed as five `useState` calls
 * plus a `useEffect` that bumps a `key` prop, they are only observable in a real
 * browser — which is how teams end up "fixing" them with retry loops inside
 * Playwright helpers instead of fixing the state machine.
 *
 * See README → "Failure mode 3: the bug that hides one level too high".
 */

import { DEFAULT_PAGE_SIZE, type SortDirection } from './bookings'

/**
 * Column id for sort. Kept as `string` so bookings and travellers (and any
 * future index) can share this reducer without importing each other's keys.
 */
export type ListSortKey = string

export interface ListIndexState {
  /** What is in the search box right now — changes on every keystroke. */
  searchInput: string
  /** The debounced value actually applied to the row set. */
  appliedQuery: string
  sortKey: ListSortKey
  sortDirection: SortDirection
  page: number
  pageSize: number
  /** Explicitly selected row ids. Empty when `selectAllMatching` is true. */
  selectedIds: readonly string[]
  /**
   * "Select every row that matches the current query", including rows on pages
   * the user has never seen. Mutually exclusive with `selectedIds`.
   */
  selectAllMatching: boolean
}

export type ListIndexAction =
  | { type: 'searchInputChanged'; value: string }
  | { type: 'searchSettled'; value: string }
  | { type: 'sortToggled'; key: ListSortKey }
  | { type: 'pageChanged'; page: number }
  | { type: 'pageSizeChanged'; pageSize: number }
  | { type: 'rowToggled'; id: string }
  | { type: 'pageSelectionToggled'; idsOnPage: readonly string[] }
  | { type: 'selectAllMatchingRequested' }
  | { type: 'selectionCleared' }

export function initialListIndexState(
  overrides: Partial<ListIndexState> = {},
): ListIndexState {
  return {
    searchInput: '',
    appliedQuery: '',
    sortKey: 'createdAt',
    sortDirection: 'desc',
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    selectedIds: [],
    selectAllMatching: false,
    ...overrides,
  }
}

const CLEARED = { selectedIds: [] as readonly string[], selectAllMatching: false }

export function listIndexReducer(
  state: ListIndexState,
  action: ListIndexAction,
): ListIndexState {
  switch (action.type) {
    /**
     * Typing must never touch the selection. Only the *applied* query does,
     * because only the applied query changes which rows exist.
     */
    case 'searchInputChanged':
      return { ...state, searchInput: action.value }

    /**
     * The debounce fired.
     *
     * THE INVARIANT THAT MATTERS: a settle carrying a value we have already
     * applied is a no-op. Without this guard, a debounce that fires after the
     * user has ticked a row wipes the selection, and the confirm dialog opens
     * reading "Delete 0 bookings" — a race that only reproduces under real
     * typing latency, which is exactly why it tends to get papered over with a
     * retry loop in the browser suite rather than fixed here.
     *
     * When the query genuinely changes, clearing IS correct: the user must not
     * act on rows they can no longer see.
     */
    case 'searchSettled':
      if (action.value === state.appliedQuery) return state
      return { ...state, appliedQuery: action.value, page: 1, ...CLEARED }

    /**
     * Sorting reorders the matching rows but does not change the set, so the
     * selection survives. Page resets to 1 because "page 3 of the old order" is
     * meaningless to the user.
     */
    case 'sortToggled':
      return {
        ...state,
        sortKey: action.key,
        sortDirection:
          state.sortKey === action.key && state.sortDirection === 'asc' ? 'desc' : 'asc',
        page: 1,
      }

    case 'pageChanged':
      return { ...state, page: Math.max(1, action.page) }

    /** Same matching set, different window over it — selection survives. */
    case 'pageSizeChanged':
      return { ...state, pageSize: action.pageSize, page: 1 }

    /** Ticking a row leaves select-all-matching mode. */
    case 'rowToggled': {
      const selected = new Set(state.selectedIds)
      if (selected.has(action.id)) selected.delete(action.id)
      else selected.add(action.id)
      return { ...state, selectedIds: [...selected], selectAllMatching: false }
    }

    /**
     * The header checkbox. Selects every row on the *current page*; unselects
     * them if they are all already selected. Rows selected on other pages are
     * left alone.
     */
    case 'pageSelectionToggled': {
      const selected = new Set(state.selectedIds)
      const allOnPageSelected =
        action.idsOnPage.length > 0 && action.idsOnPage.every((id) => selected.has(id))
      for (const id of action.idsOnPage) {
        if (allOnPageSelected) selected.delete(id)
        else selected.add(id)
      }
      return { ...state, selectedIds: [...selected], selectAllMatching: false }
    }

    /** The "Select all N" banner action. */
    case 'selectAllMatchingRequested':
      return { ...state, selectedIds: [], selectAllMatching: true }

    case 'selectionCleared':
      return { ...state, ...CLEARED }

    default: {
      const _exhaustive: never = action
      return _exhaustive
    }
  }
}

/** How many rows the user believes they have selected, for banners and dialogs. */
export function selectionCount(state: ListIndexState, totalMatching: number): number {
  return state.selectAllMatching ? totalMatching : state.selectedIds.length
}

/**
 * The banner appears once a full page is selected but more rows match beyond it
 * — the moment the user's intent ("all of them") outruns what they can tick.
 */
export function shouldOfferSelectAll(
  state: ListIndexState,
  idsOnPage: readonly string[],
  totalMatching: number,
): boolean {
  if (state.selectAllMatching) return false
  if (idsOnPage.length === 0) return false
  if (totalMatching <= idsOnPage.length) return false
  return idsOnPage.every((id) => state.selectedIds.includes(id))
}
