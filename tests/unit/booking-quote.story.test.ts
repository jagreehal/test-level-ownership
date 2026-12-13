import { story } from 'executable-stories-vitest'
import { describe, expect, it } from 'vitest'
import { quoteTrip } from '../../src/tools/booking-tool'

// UNIT TIER — pure logic, no DOM, no network. The cheapest, fastest tests.
// These own the booking quote rules; no other tier should re-verify them.
describe('Booking quote (unit)', () => {
  it('uses the route table for a known corridor', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('a London to Lisbon weekend trip with a £500 budget')
    story.when('a trip quote is requested')
    const result = quoteTrip('London', 'Lisbon', 500)
    story.then('the quote recommends a flight that fits the budget')
    expect(result).toMatchObject({
      recommendedMode: 'flight',
      estimatedCost: 180,
      fitsBudget: true,
    })
  })

  it('flags routes that break the budget', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('a New York to San Francisco trip with a £250 budget')
    story.when('a trip quote is requested')
    const result = quoteTrip('New York', 'San Francisco', 250)
    story.then('the quote reports that the estimate is over budget')
    expect(result.fitsBudget).toBe(false)
    expect(result.estimatedCost).toBe(320)
  })

  it('falls back to a default estimate for unknown routes', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('a route the table does not know about')
    story.when('a trip quote is requested')
    story.then('the default estimate is used instead of throwing')
    expect(quoteTrip('Leeds', 'Porto', 400)).toMatchObject({
      recommendedMode: 'flight',
      estimatedCost: 260,
    })
  })
})
