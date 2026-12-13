import { type InferUITool, tool, type UIToolInvocation } from 'ai'
import { z } from 'zod'

/**
 * Contract for the upstream weather provider (wttr.in `?format=j1`, subset).
 *
 * This schema is the *boundary contract*: the integration tier checks the mocked
 * response against it, which proves the fixture and this schema agree. It cannot
 * see an upstream change while both stay the same; only a live check can. See
 * tests/integration/weather-tool.msw.story.test.ts.
 */
export const WeatherApiResponse = z.object({
  current_condition: z
    .array(
      z.object({
        temp_C: z.string(),
        temp_F: z.string(),
        weatherDesc: z.array(z.object({ value: z.string() })).min(1),
      }),
    )
    .min(1),
})
export type WeatherApiResponse = z.infer<typeof WeatherApiResponse>

export type Weather = {
  location: string
  temperature: number
  condition: string
}

const WEATHER_BASE = globalThis.process?.env?.WEATHER_API_BASE_URL ?? 'https://wttr.in'

/**
 * Fetch + map current weather. `fetch` is injected so tests can mock the
 * network without a global patch; production uses the platform `fetch`.
 */
export async function getWeather(
  location: string,
  deps: { fetch?: typeof fetch } = {},
): Promise<Weather> {
  const doFetch = deps.fetch ?? fetch
  const res = await doFetch(`${WEATHER_BASE}/${encodeURIComponent(location)}?format=j1`)
  if (!res.ok) {
    throw new Error(`Weather provider returned ${res.status}`)
  }
  const data = WeatherApiResponse.parse(await res.json())
  const current = data.current_condition[0]
  return {
    location,
    temperature: Number(current.temp_F),
    condition: current.weatherDesc[0].value,
  }
}

export const weatherTool = tool({
  description: 'Get the current weather for a location',
  inputSchema: z.object({
    location: z.string().describe('The city and state'),
  }),
  execute: async ({ location }) => getWeather(location),
})

export type WeatherUITool = InferUITool<typeof weatherTool>
export type WeatherToolInvocation = UIToolInvocation<typeof weatherTool>
