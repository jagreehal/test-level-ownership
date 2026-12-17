import type { Meta, StoryObj } from '@storybook/react-vite'
import { BookingToolPart } from './chat-tool-parts'
import { errored, result, running } from './BookingToolPart.test-data'

/**
 * COMPONENT TIER — the states of one surface, for people to open.
 *
 * The invocations live in BookingToolPart.test-data.ts; BookingToolPart.test.tsx
 * renders the same ones. See README → Where the claim lives.
 */
const meta = {
  title: 'Chat/BookingToolPart',
  component: BookingToolPart,
} satisfies Meta<typeof BookingToolPart>

export default meta
type Story = StoryObj<typeof meta>

export const Running: Story = { args: { invocation: running } }

export const Result: Story = { args: { invocation: result } }

export const Errored: Story = { args: { invocation: errored } }
