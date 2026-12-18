import { createAgentUIStreamResponse } from 'ai'
import { MockLanguageModelV4, simulateReadableStream } from 'ai/test'
import { story } from 'executable-stories-vitest'
import { http, HttpResponse } from 'msw/http'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { createChatAgent } from '../../src/server/agent'
import { WEATHER_PROVIDER_OK } from '../../src/msw/handlers'

// INTEGRATION TIER (mocked LLM) — "the second thing we want": mock the model.
// A MockLanguageModelV4 drives the real ToolLoopAgent through a tool-call loop,
// while MSW mocks the weather tool's upstream API. No real model, no network,
// fully deterministic — yet the orchestration, tool wiring, and UI stream
// assembly are all the production code paths.
const server = setupServer(
  http.get('https://wttr.in/:location', () => HttpResponse.json(WEATHER_PROVIDER_OK)),
)
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

// Typed chunks, no cast: AI SDK 7 only runs tools when finishReason is the
// { unified, raw } object, and a cast here once hid exactly that change.
const usage = (input: number, output: number) => ({
  inputTokens: { total: input, noCache: input, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: output, text: output, reasoning: 0 },
})

/** Mock model: step 1 calls the weather tool, step 2 answers in text. */
function mockWeatherModel() {
  let step = 0
  return new MockLanguageModelV4({
    doStream: async () => {
      step += 1
      if (step === 1) {
        return {
          stream: simulateReadableStream({
            chunks: [
              {
                type: 'tool-call',
                toolCallId: 'call-1',
                toolName: 'weather',
                input: JSON.stringify({ location: 'San Francisco' }),
              },
              { type: 'finish', finishReason: { unified: 'tool-calls', raw: 'tool_calls' }, usage: usage(5, 3) },
            ],
          }),
        }
      }
      return {
        stream: simulateReadableStream({
          chunks: [
            { type: 'text-start', id: 't1' },
            { type: 'text-delta', id: 't1', delta: 'It is 72°F and Sunny in San Francisco.' },
            { type: 'text-end', id: 't1' },
            { type: 'finish', finishReason: { unified: 'stop', raw: 'stop' }, usage: usage(9, 11) },
          ],
        }),
      }
    },
  })
}

describe('Chat agent (integration · mocked LLM)', () => {
  it('runs the routed weather specialist and assembles a UI message stream', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'llm-mock'])
    story.given('a mocked weather specialist that calls the weather tool then answers in text')
    story.given('MSW mocking the weather provider with 72°F sunny')

    const agent = createChatAgent(mockWeatherModel(), 'weather')
    story.when('the routed specialist handles a Lisbon weather-and-packing question')
    const response = await createAgentUIStreamResponse({
      agent,
      uiMessages: [
        {
          id: 'u1',
          role: 'user',
          parts: [{ type: 'text', text: 'What will the weather be like in Lisbon this weekend?' }],
        },
      ],
    })
    const body = await response.text()

    story.then('the stream contains the tool call, the tool output, and the final answer')
    expect(body).toContain('"toolName":"weather"')
    expect(body).toContain('"temperature":72')
    expect(body).toContain('"condition":"Sunny"')
    expect(body).toContain('72°F and Sunny in San Francisco')
    story.code({ label: 'Assembled UI message stream', lang: 'text', content: body })
  })
})
