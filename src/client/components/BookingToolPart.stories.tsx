import type { Meta, StoryObj } from '@storybook/react-vite'
import type { BookingToolInvocation } from '@/tools'
import { BookingToolPart } from './chat-tool-parts'

/**
 * COMPONENT TIER — the variation matrix for ONE surface.
 *
 * States here, claims in BookingToolPart.test.tsx. See README → Where the claim lives.
 */
const meta = {
  title: 'Chat/BookingToolPart',
  component: BookingToolPart,
} satisfies Meta<typeof BookingToolPart>

export default meta
type Story = StoryObj<typeof meta>

const invocation = (i: BookingToolInvocation) => ({ invocation: i })

export const Running: Story = {
  args: invocation({
    type: 'tool-booking',
    toolCallId: 'c1',
    state: 'input-available',
    input: { origin: 'London', destination: 'Lisbon', budget: 500 },
  } as BookingToolInvocation),
}

export const Result: Story = {
  args: invocation({
    type: 'tool-booking',
    toolCallId: 'c1',
    state: 'output-available',
    input: { origin: 'London', destination: 'Lisbon', budget: 500 },
    output: {
      origin: 'London',
      destination: 'Lisbon',
      recommendedMode: 'flight',
      estimatedCost: 180,
      fitsBudget: true,
      bookingAdvice: 'Book 3 to 5 weeks out for the best nonstop fares.',
    },
  } as BookingToolInvocation),
}

export const Errored: Story = {
  args: invocation({
    type: 'tool-booking',
    toolCallId: 'c1',
    state: 'output-error',
    input: { origin: 'London', destination: 'Lisbon', budget: 500 },
    errorText: 'Booking quote could not be calculated',
  } as BookingToolInvocation),
}
