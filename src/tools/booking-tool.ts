import { type InferUITool, tool, type UIToolInvocation } from 'ai'
import { z } from 'zod'

export type TransportMode = 'flight' | 'train'

export type BookingQuote = {
  origin: string
  destination: string
  recommendedMode: TransportMode
  estimatedCost: number
  fitsBudget: boolean
  bookingAdvice: string
}

const ROUTE_ESTIMATES: Record<string, Omit<BookingQuote, 'origin' | 'destination' | 'fitsBudget'>> = {
  'london:lisbon': {
    recommendedMode: 'flight',
    estimatedCost: 180,
    bookingAdvice: 'Book 3 to 5 weeks out for the best nonstop fares.',
  },
  'london:paris': {
    recommendedMode: 'train',
    estimatedCost: 140,
    bookingAdvice: 'Eurostar is usually the smoothest option for a short city break.',
  },
  'new york:san francisco': {
    recommendedMode: 'flight',
    estimatedCost: 320,
    bookingAdvice: 'Midweek departures are usually cheaper than Friday evening flights.',
  },
}

const DEFAULT_ESTIMATE: Omit<BookingQuote, 'origin' | 'destination' | 'fitsBudget'> = {
  recommendedMode: 'flight',
  estimatedCost: 260,
  bookingAdvice: 'Compare one stop versus nonstop routes before booking.',
}

function routeKey(origin: string, destination: string) {
  return `${origin.trim().toLowerCase()}:${destination.trim().toLowerCase()}`
}

/** Pure trip-pricing logic — deterministic and cheap enough for the unit tier. */
export function quoteTrip(origin: string, destination: string, budget: number): BookingQuote {
  const estimate = ROUTE_ESTIMATES[routeKey(origin, destination)] ?? DEFAULT_ESTIMATE
  return {
    origin,
    destination,
    ...estimate,
    fitsBudget: estimate.estimatedCost <= budget,
  }
}

export const bookingTool = tool({
  description: 'Estimate travel cost and booking advice for a city-to-city trip',
  inputSchema: z.object({
    origin: z.string().describe('The departure city'),
    destination: z.string().describe('The destination city'),
    budget: z.number().positive().describe('The traveller budget in GBP or USD'),
  }),
  execute: async ({ origin, destination, budget }) => quoteTrip(origin, destination, budget),
})

export type BookingUITool = InferUITool<typeof bookingTool>
export type BookingToolInvocation = UIToolInvocation<typeof bookingTool>
