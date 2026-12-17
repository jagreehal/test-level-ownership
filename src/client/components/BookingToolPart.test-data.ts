import type { BookingToolInvocation } from '@/tools'

/** The three states of a booking quote. The stories show them; the tests render them. */
const input = { origin: 'London', destination: 'Lisbon', budget: 500 }

export const running: BookingToolInvocation = {
  toolCallId: 'c1',
  state: 'input-available',
  input,
}

export const result: BookingToolInvocation = {
  toolCallId: 'c1',
  state: 'output-available',
  input,
  output: {
    origin: 'London',
    destination: 'Lisbon',
    recommendedMode: 'flight',
    estimatedCost: 180,
    fitsBudget: true,
    bookingAdvice: 'Book 3 to 5 weeks out for the best nonstop fares.',
  },
}

export const errored: BookingToolInvocation = {
  toolCallId: 'c1',
  state: 'output-error',
  input,
  errorText: 'Booking quote could not be calculated',
}
