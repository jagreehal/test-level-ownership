import { Output, ToolLoopAgent, type LanguageModel } from 'ai'
import { z } from 'zod'

export const TripCategorySchema = z.enum(['weather', 'booking', 'general'])
export type TripCategory = z.infer<typeof TripCategorySchema>

export const RouteDecisionSchema = z.object({
  category: TripCategorySchema,
  reasoning: z.string().describe('One short clause on why this category fits best'),
})
export type RouteDecision = z.infer<typeof RouteDecisionSchema>

export const ROUTER_INSTRUCTIONS = `
You triage a traveller's message for TripMate into exactly one category.
weather: what to pack, what to wear, the climate, conditions, or the forecast.
booking: flights, trains, how to get there, pricing, or budget.
general: anything else, such as timing, neighbourhoods, food, or recommendations.
Pick the single best fit.
`.trim()

export function createTripRouter(model: LanguageModel) {
  return new ToolLoopAgent({
    model,
    output: Output.object({ schema: RouteDecisionSchema }),
    instructions: ROUTER_INSTRUCTIONS,
  })
}

/**
 * Route the latest traveller request to one specialist. Tests can inject
 * `classify` for determinism; production falls back to a real model router.
 */
export async function routeTripRequest(
  input: string,
  deps: {
    model?: LanguageModel
    classify?: (input: string) => Promise<RouteDecision>
  },
): Promise<RouteDecision> {
  if (deps.classify) {
    return deps.classify(input)
  }

  if (!deps.model) {
    throw new Error('routeTripRequest requires either a model or a classify stub')
  }

  const result = await createTripRouter(deps.model).generate({ prompt: input })
  return result.output
}
