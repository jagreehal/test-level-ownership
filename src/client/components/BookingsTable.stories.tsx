import type { Meta, StoryObj } from '@storybook/react-vite'
import { BOOKINGS } from '@/server/bookings-store'
import { SORTED_BY_REFERENCE, TableHarness } from './BookingsTable.harness'

/**
 * COMPONENT TIER — the states of this surface that a person would open.
 *
 * ## Why there are four stories here and eleven claims next door
 *
 * Per README → Where the claim lives, a story shows a state and a test owns the
 * claim about it. These four are states somebody browses: a populated table, a
 * loading table, an empty one, and an empty one carrying a caller's own message.
 * BookingsTable.test.tsx renders the same props to assert on them.
 *
 * The number of stories does not grow with the number of tests. The mechanics
 * live in BookingsTable.test.tsx: sort toggling in both
 * directions, all four pagination controls, page-size changes, page-level
 * selection, the select-all banner. Each of those renders the same table with
 * the same sixty-four rows, so putting them here would add eight
 * indistinguishable entries to the catalogue and nothing a designer wants to
 * look at.
 *
 * The level rule has not moved: if a behaviour can be reached by
 * clicking within one surface, with no navigation and no server, it is proved in
 * this tier and nowhere above. Teams reach for Playwright here instead, once per
 * entity, and pay for it on the fifth copy rather than the first.
 */
const meta = {
  title: 'Bookings/BookingsTable',
  component: TableHarness,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof TableHarness>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { data: BOOKINGS, initial: SORTED_BY_REFERENCE },
}

export const Loading: Story = {
  args: { data: BOOKINGS, isLoading: true },
}

export const Empty: Story = {
  args: { data: [] },
}

export const CustomEmptyState: Story = {
  args: {
    data: [],
    emptyState: <p>This agency has no bookings yet.</p>,
  },
}
