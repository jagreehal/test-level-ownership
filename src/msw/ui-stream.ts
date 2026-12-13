/**
 * One source of truth for the AI SDK *UI message stream* wire format.
 *
 * The byte sequence and headers below were captured from the real AI SDK
 * (`streamText(...).toUIMessageStreamResponse()`) so hand-authored mocks match
 * exactly what `useChat` expects. Reused by:
 *   - MSW handlers (Storybook + dev)        — src/msw/handlers.ts
 *   - Playwright route.fulfill (e2e mock)    — e2e/helpers.ts
 * Keeping the format in one place means a protocol change is fixed once.
 */

// Captured verbatim from `UI_MESSAGE_STREAM_HEADERS` in `ai`.
export const UI_STREAM_HEADERS: Record<string, string> = {
  'content-type': 'text/event-stream',
  'cache-control': 'no-cache',
  connection: 'keep-alive',
  'x-vercel-ai-ui-message-stream': 'v1',
  'x-accel-buffering': 'no',
}

export type UIChunk = Record<string, unknown>

/** Serialise chunks to the SSE body, terminated by the `[DONE]` sentinel. */
export function toSse(chunks: UIChunk[]): string {
  return chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`).join('') + 'data: [DONE]\n\n'
}

/** A native Response carrying the whole UI message stream at once (Playwright). */
export function uiStreamResponse(chunks: UIChunk[]): Response {
  return new Response(toSse(chunks), { status: 200, headers: { ...UI_STREAM_HEADERS } })
}

// ── Fixture builders (deterministic ids so snapshots/HAR stay stable) ────────

/** A plain assistant text reply, optionally split into deltas to look streamed. */
export function textReply(text: string, parts = 1): UIChunk[] {
  const deltas = splitInto(text, parts).map((delta) => ({ type: 'text-delta', id: 'text', delta }))
  return [
    { type: 'start' },
    { type: 'start-step' },
    { type: 'text-start', id: 'text' },
    ...deltas,
    { type: 'text-end', id: 'text' },
    { type: 'finish-step' },
    { type: 'finish' },
  ]
}

/** A weather tool call (input → output) followed by a streamed text answer. */
export function weatherReply(opts: {
  location: string
  temperature: number
  condition: string
  text: string
}): UIChunk[] {
  return [
    { type: 'start' },
    { type: 'start-step' },
    {
      type: 'tool-input-available',
      toolCallId: 'call-weather',
      toolName: 'weather',
      input: { location: opts.location },
    },
    {
      type: 'tool-output-available',
      toolCallId: 'call-weather',
      output: {
        location: opts.location,
        temperature: opts.temperature,
        condition: opts.condition,
      },
    },
    { type: 'finish-step' },
    { type: 'start-step' },
    { type: 'text-start', id: 'text' },
    { type: 'text-delta', id: 'text', delta: opts.text },
    { type: 'text-end', id: 'text' },
    { type: 'finish-step' },
    { type: 'finish' },
  ]
}

/** A booking tool call (input → output) followed by a streamed travel answer. */
export function bookingReply(opts: {
  origin: string
  destination: string
  budget: number
  recommendedMode: 'flight' | 'train'
  estimatedCost: number
  fitsBudget: boolean
  bookingAdvice: string
  text: string
}): UIChunk[] {
  return [
    { type: 'start' },
    { type: 'start-step' },
    {
      type: 'tool-input-available',
      toolCallId: 'call-booking',
      toolName: 'booking',
      input: { origin: opts.origin, destination: opts.destination, budget: opts.budget },
    },
    {
      type: 'tool-output-available',
      toolCallId: 'call-booking',
      output: {
        origin: opts.origin,
        destination: opts.destination,
        recommendedMode: opts.recommendedMode,
        estimatedCost: opts.estimatedCost,
        fitsBudget: opts.fitsBudget,
        bookingAdvice: opts.bookingAdvice,
      },
    },
    { type: 'finish-step' },
    { type: 'start-step' },
    { type: 'text-start', id: 'text' },
    { type: 'text-delta', id: 'text', delta: opts.text },
    { type: 'text-end', id: 'text' },
    { type: 'finish-step' },
    { type: 'finish' },
  ]
}

function splitInto(text: string, parts: number): string[] {
  if (parts <= 1) return [text]
  const size = Math.ceil(text.length / parts)
  const out: string[] = []
  for (let i = 0; i < text.length; i += size) out.push(text.slice(i, i + size))
  return out
}
