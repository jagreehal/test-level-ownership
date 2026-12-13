import { story } from 'executable-stories-vitest'
import { describe, expect, it } from 'vitest'
import { DEFAULT_PRICING, estimateCostUsd } from '../../src/lib/usage'

describe('Cost estimation (unit)', () => {
  it('prices a response from token usage', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('a response using 1,000,000 input and 1,000,000 output tokens')
    story.when('the cost is estimated with the default pricing')
    const cost = estimateCostUsd(
      { inputTokens: 1_000_000, outputTokens: 1_000_000 },
      DEFAULT_PRICING,
    )
    story.then('it equals input + output price per million ($3 + $15 = $18)')
    expect(cost).toBeCloseTo(18)
  })

  it('returns zero for an empty response', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.then('no tokens cost nothing')
    expect(estimateCostUsd({ inputTokens: 0, outputTokens: 0 })).toBe(0)
  })
})
