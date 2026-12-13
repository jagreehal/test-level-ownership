import { ollama } from 'ai-sdk-ollama'
import { type LanguageModel, ToolLoopAgent, type ToolSet } from 'ai'
import { bookingTool, weatherTool } from '../tools'
import type { TripCategory } from './router'

export const ROUTED_SYSTEM_PROMPTS: Record<TripCategory, string> = {
  weather: `
You are TripMate's weather and packing specialist.
Answer in two or three sentences.
Use the weather tool when the traveller needs conditions, temperature, or packing guidance.
`.trim(),
  booking: `
You are TripMate's transport and budget specialist.
Answer in two or three sentences.
Use the booking tool when the traveller asks about routes, cost, or whether a trip fits the budget.
`.trim(),
  general: `
You are TripMate, a friendly general trip advisor.
Answer in two or three sentences with concrete, practical suggestions.
Do not invent prices or weather if the traveller asked for those; those belong to specialists.
`.trim(),
}

const SPECIALIST_TOOLS: Record<TripCategory, ToolSet> = {
  weather: { weather: weatherTool },
  booking: { booking: bookingTool },
  general: {},
}

/**
 * Shared runtime definition for the chat agent. Production and integration
 * tests reuse this seam so prompt and tool wiring do not drift across layers.
 */
export function createChatRuntime(model: LanguageModel, category: TripCategory) {
  return {
    model,
    instructions: ROUTED_SYSTEM_PROMPTS[category],
    tools: SPECIALIST_TOOLS[category],
  } as const
}

/**
 * Build the chat agent with an injectable model. Production wires Ollama; the
 * integration tier injects a deterministic `MockLanguageModelV2` so the "mock
 * the LLM" tests never hit a real model. This `(args, deps)` seam is what makes
 * the agent testable without touching the network.
 */
export function createChatAgent(model: LanguageModel, category: TripCategory) {
  return new ToolLoopAgent(createChatRuntime(model, category))
}

export const defaultChatAgent = createChatAgent(ollama('llama3.2'), 'general')
