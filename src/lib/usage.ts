/** Token usage from a model response. */
export type Usage = {
  inputTokens: number
  outputTokens: number
}

/** Price per 1M tokens, in USD (illustrative defaults). */
export type Pricing = {
  inputPerMTok: number
  outputPerMTok: number
}

export const DEFAULT_PRICING: Pricing = {
  inputPerMTok: 3,
  outputPerMTok: 15,
}

/**
 * Estimate the USD cost of a single model response. Pure function — the
 * canonical "unit tier" subject: deterministic, no DOM, no network.
 */
export function estimateCostUsd(usage: Usage, pricing: Pricing = DEFAULT_PRICING): number {
  const input = (usage.inputTokens / 1_000_000) * pricing.inputPerMTok
  const output = (usage.outputTokens / 1_000_000) * pricing.outputPerMTok
  return input + output
}
