import { useReducer } from 'react'
import { TRAVELLERS_WITH_COUNTS } from '@/server/bookings-store'
import { describe, expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { paginate } from '@/lib/bookings'
import { initialListIndexState, listIndexReducer, type ListIndexState } from '@/lib/list-index'
import { filterTravellers, sortTravellers, type TravellerSortKey } from '@/lib/travellers'
import { TravellersTable } from './TravellersTable'

/**
 * COMPONENT TIER — wiring checks for the travellers table (model 4, no story).
 *
 * The transitions are shared and owned by the list-index reducer's unit tests,
 * and BookingsTable.test.tsx owns the mechanics in full. But this markup is a
 * copy with its own event handlers, and testing BookingsTable does not prove
 * these buttons dispatch. So this file asks one question per control: is it
 * wired? It is not a second mechanics suite. Delete it when the two tables
 * share an IndexTable.
 */
function Harness({ initial }: { initial: Partial<ListIndexState> }) {
  const [state, dispatch] = useReducer(listIndexReducer, initialListIndexState(initial))
  const matching = sortTravellers(
    filterTravellers(TRAVELLERS_WITH_COUNTS, state.appliedQuery),
    state.sortKey as TravellerSortKey,
    state.sortDirection,
  )
  return (
    <TravellersTable
      rows={paginate(matching, state.page, state.pageSize)}
      totalMatching={matching.length}
      state={state}
      dispatch={dispatch}
    />
  )
}

// Five seeded travellers at two a page gives three pages, so every control has somewhere to go.
const BY_NAME = { sortKey: 'name', sortDirection: 'asc', pageSize: 2 } as const

describe('travellers table wiring (model 4: no story)', () => {
  test('a column header dispatches a sort', async () => {
    const screen = await render(<Harness initial={BY_NAME} />)

    await screen.getByRole('button', { name: /^Name/ }).click()

    await expect.element(screen.getByRole('row').nth(1)).toMatchTextContent('Eo Marchetti')
    await expect
      .element(screen.getByRole('columnheader', { name: /Name/ }))
      .toHaveAttribute('aria-sort', 'descending')
  })

  test('the pagination buttons and page-size select dispatch', async () => {
    const screen = await render(<Harness initial={BY_NAME} />)
    const pageInfo = screen.getByTestId('travellers-page-info')

    await screen.getByRole('button', { name: 'Next page' }).click()
    await expect.element(pageInfo).toHaveTextContent('Page 2 of 3')
    await screen.getByRole('button', { name: 'Last page' }).click()
    await expect.element(pageInfo).toHaveTextContent('Page 3 of 3')
    await screen.getByRole('button', { name: 'Previous page' }).click()
    await expect.element(pageInfo).toHaveTextContent('Page 2 of 3')
    await screen.getByRole('button', { name: 'First page' }).click()
    await expect.element(pageInfo).toHaveTextContent('Page 1 of 3')

    await screen.getByTestId('travellers-page-size').click()
    // The Select portals its options outside the rendered container.
    await page.getByRole('option', { name: '10', exact: true }).click()
    await expect.element(pageInfo).toHaveTextContent('Page 1 of 1')
  })

  test('the checkboxes and select-all buttons dispatch', async () => {
    const screen = await render(<Harness initial={BY_NAME} />)

    await screen.getByRole('checkbox', { name: 'Select Ada Okonkwo' }).click()
    await expect.element(screen.getByRole('checkbox', { name: 'Select Ada Okonkwo' })).toBeChecked()

    await screen.getByTestId('travellers-select-page').click()
    await screen.getByRole('button', { name: 'Select all 5' }).click()
    await expect
      .element(screen.getByTestId('travellers-select-all-active'))
      .toMatchTextContent('All 5 matching travellers are selected.')

    await screen.getByRole('button', { name: 'Clear selection' }).click()
    await expect.element(screen.getByRole('checkbox', { name: 'Select Ada Okonkwo' })).not.toBeChecked()
  })
})
