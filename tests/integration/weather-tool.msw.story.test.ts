import { story } from 'executable-stories-vitest'
import { http, HttpResponse } from 'msw/http'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { WEATHER_PROVIDER_OK } from '../../src/msw/handlers'
import { getWeather, WeatherApiResponse } from '../../src/tools/weather-tool'

// INTEGRATION TIER (mocked external API) — exercises the real getWeather code
// path including fetch + parse, but the upstream provider is mocked with MSW so
// the test is deterministic, offline, and free. "Integration tests where we can
// mock responses."
const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('Weather tool (integration · MSW)', () => {
  it('maps a mocked provider response to weather', async ({ task }) => {
    story.init(task)
    story.tag('integration')
    story.given('the weather provider returns 72°F and sunny')
    story.json({ label: 'Mocked wttr.in response', value: WEATHER_PROVIDER_OK })
    server.use(http.get('https://wttr.in/:location', () => HttpResponse.json(WEATHER_PROVIDER_OK)))

    story.when('getWeather is called for San Francisco')
    const weather = await getWeather('San Francisco')

    story.then('the response is mapped to { location, temperature, condition }')
    expect(weather).toEqual({ location: 'San Francisco', temperature: 72, condition: 'Sunny' })
    story.json({ label: 'Mapped weather', value: weather })
  })

  it('the fixture matches the boundary schema', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'contract'])
    story.given('the boundary contract schema for the weather provider')
    story.when('the mock payload is validated against it')
    story.then('it parses — fixture and schema agree (an upstream change needs a live check)')
    expect(() => WeatherApiResponse.parse(WEATHER_PROVIDER_OK)).not.toThrow()
  })

  it('surfaces an upstream failure as an error', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'negative'])
    story.given('the provider returns 503')
    server.use(http.get('https://wttr.in/:location', () => new HttpResponse('down', { status: 503 })))
    story.when('getWeather is called')
    story.then('it rejects with the upstream status')
    await expect(getWeather('Nowhere')).rejects.toThrow(/503/)
  })
})
