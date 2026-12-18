import { simulateReadableStream } from 'ai'
import { http, HttpResponse } from 'msw/http'
import { bookingReply, textReply, UI_STREAM_HEADERS, type UIChunk, weatherReply } from './ui-stream'

/**
 * A *delayed* streaming Response built with the AI SDK's own
 * `simulateReadableStream`, so the UI visibly streams chunk-by-chunk in the dev
 * app and Storybook. (Playwright uses the instant `uiStreamResponse` instead.)
 */
function simulatedStreamResponse(
  chunks: UIChunk[],
  { initialDelayInMs = 200, chunkDelayInMs = 60 } = {},
): Response {
  const sse = chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`)
  sse.push('data: [DONE]\n\n')
  return new Response(
    simulateReadableStream({ initialDelayInMs, chunkDelayInMs, chunks: sse }).pipeThrough(
      new TextEncoderStream(),
    ),
    { status: 200, headers: { ...UI_STREAM_HEADERS } },
  )
}

/**
 * Scenario-driven `/api/chat` mocks. Stories and the dev app pick a scenario;
 * the same builder serves all of them, so the mock can never drift from the
 * wire format the real endpoint produces (see ui-stream.ts).
 */
export type ChatScenario = 'weather' | 'booking' | 'general' | 'error'

export function chatHandler(scenario: ChatScenario = 'weather') {
  return http.post('/api/chat', () => {
    switch (scenario) {
      case 'general':
        return simulatedStreamResponse(
          textReply('Start in Alfama for sunset, then go hunting for grilled sardines and pasteis de nata.', 3),
        )
      case 'booking':
        return simulatedStreamResponse(
          bookingReply({
            origin: 'London',
            destination: 'Lisbon',
            budget: 500,
            recommendedMode: 'flight',
            estimatedCost: 180,
            fitsBudget: true,
            bookingAdvice: 'Book 3 to 5 weeks out for the best nonstop fares.',
            text: 'A return flight from London to Lisbon is about £180, so it fits inside a £500 weekend budget.',
          }),
        )
      case 'error':
        return new HttpResponse('The assistant is temporarily unavailable.', { status: 500 })
      case 'weather':
      default:
        return simulatedStreamResponse(
          weatherReply({
            location: 'Lisbon',
            temperature: 72,
            condition: 'Sunny',
            text: 'It is 72°F and sunny in Lisbon.',
          }),
        )
    }
  })
}

/** Canonical successful upstream weather payload (wttr.in `?format=j1` subset). */
export const WEATHER_PROVIDER_OK = {
  current_condition: [
    { temp_C: '22', temp_F: '72', weatherDesc: [{ value: 'Sunny' }] },
  ],
}

export const handlers = [chatHandler('weather')]
