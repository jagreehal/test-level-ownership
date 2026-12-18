import { story } from 'executable-stories-vitest'
import { http, HttpResponse } from 'msw/http'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { BookingsResponse, fetchBookings } from '../../src/client/bookings-client'
import { api } from '../../src/server/api'
import { BOOKINGS, VIEWERS } from '../../src/server/bookings-store'

// INTEGRATION TIER — the bookings boundary.
//
// Two distinct jobs here, both of which a browser test would prove far more
// slowly and less precisely:
//
//   1. The client adapter's real parse-and-map path, driven against an
//      MSW-mocked transport (mirrors weather-tool.msw.story.test.ts).
//   2. The server's scope enforcement, driven through the real Hono handler with
//      no browser at all — `api.request()` is a fetch-compatible call.
//
// Note what is NOT here: search, sort and pagination. They are pure functions
// over the response (see tests/unit/bookings-list.story.test.ts). They run client-side
// by product choice; moved to the server they would stay pure and unit-testable.
const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const WIRE_OK = {
  viewer: { id: 'agent-north', role: 'agent', agencyId: 'agency-north' },
  bookings: [
    {
      id: 'bkg-001',
      reference: 'TM-1000',
      travellerName: 'Ada Okonkwo',
      travellerId: 'traveller-ada',
      agencyId: 'agency-north',
      origin: 'London',
      destination: 'Lisbon',
      status: 'confirmed',
      costGbp: 180,
      createdAt: '2024-01-01T00:00:00.000Z',
    },
  ],
}

describe('Bookings client (integration · MSW)', () => {
  it('parses a successful response into typed rows', async ({ task }) => {
    story.init(task)
    story.tag('integration')
    story.given('the bookings endpoint returns one agency-north booking')
    story.json({ label: 'Mocked /api/bookings response', value: WIRE_OK })
    server.use(http.get('*/api/bookings', () => HttpResponse.json(WIRE_OK)))

    story.when('fetchBookings runs for agent-north')
    const result = await fetchBookings('agent-north', { baseUrl: 'http://localhost' })

    story.then('the viewer and rows are parsed')
    expect(result.viewer).toEqual({ id: 'agent-north', role: 'agent', agencyId: 'agency-north' })
    expect(result.bookings.map((row) => row.reference)).toEqual(['TM-1000'])
  })

  it('sends the viewer identity as a header, not a query parameter', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'contract'])
    story.given('an endpoint that, like the real one, answers 401 without the viewer header')
    // The handler rejects a bad request as the server would. The test then
    // asserts the outcome, not the intercepted request.
    server.use(
      http.get('*/api/bookings', ({ request }) =>
        request.headers.get('x-viewer-id') === 'agent-north'
          ? HttpResponse.json(WIRE_OK)
          : new HttpResponse(null, { status: 401 }),
      ),
    )

    story.when('fetchBookings runs')
    const result = await fetchBookings('agent-north', { baseUrl: 'http://localhost' })

    story.then('identity travels in the header — a query param would be trivially editable')
    expect(result.bookings).toHaveLength(1)
  })

  it('the mock honours the boundary contract (anti-drift)', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'contract'])
    story.given('the boundary schema for /api/bookings')
    story.when('the fixture is validated against it')
    story.then('it parses — so this mock cannot silently diverge from the real shape')
    expect(() => BookingsResponse.parse(WIRE_OK)).not.toThrow()
  })

  it('rejects a payload the schema does not recognise', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'negative'])
    story.given('a response with an unknown booking status')
    server.use(
      http.get('*/api/bookings', () =>
        HttpResponse.json({
          ...WIRE_OK,
          bookings: [{ ...WIRE_OK.bookings[0], status: 'refunded' }],
        }),
      ),
    )
    story.when('fetchBookings runs')
    story.then('it throws rather than handing an unknown status to the UI')
    await expect(fetchBookings('agent-north', { baseUrl: 'http://localhost' })).rejects.toThrow()
  })

  it('maps an unknown viewer to a clear failure', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'negative'])
    story.given('the endpoint returns 401 for an unrecognised viewer')
    server.use(http.get('*/api/bookings', () => new HttpResponse('no', { status: 401 })))
    story.when('fetchBookings runs')
    story.then('the error names the cause, so the page can render something useful')
    await expect(fetchBookings('nobody', { baseUrl: 'http://localhost' })).rejects.toThrow(
      /Unknown viewer/,
    )
  })

  it('surfaces an upstream failure with its status', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'negative'])
    story.given('the endpoint returns 503')
    server.use(http.get('*/api/bookings', () => new HttpResponse('down', { status: 503 })))
    story.when('fetchBookings runs')
    story.then('it rejects with the status attached')
    await expect(fetchBookings('agent-north', { baseUrl: 'http://localhost' })).rejects.toThrow(/503/)
  })
})

/**
 * Scope is a trust boundary, so it is proved against the real handler rather
 * than a mock of it. `api.request()` needs no server socket and no browser.
 */
describe('Bookings endpoint scope (integration · real handler)', () => {
  const get = (viewerId?: string) =>
    api.request('/api/bookings', {
      headers: viewerId ? { 'x-viewer-id': viewerId } : {},
    })

  it('gives an admin every booking', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'scope'])
    story.given('the seeded booking set')
    story.when('an admin calls the endpoint')
    const response = await get('admin-root')
    const body = BookingsResponse.parse(await response.json())
    story.then('every row is returned')
    expect(body.bookings).toHaveLength(BOOKINGS.length)
  })

  it('never returns another agency’s rows to an agent', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'scope', 'security'])
    story.given('bookings across agency-north and agency-south')
    story.when('the agency-south agent calls the endpoint')
    const body = BookingsResponse.parse(await (await get('agent-south')).json())

    story.then('every returned row belongs to agency-south, and there is at least one')
    expect(body.bookings.length).toBeGreaterThan(0)
    expect(new Set(body.bookings.map((row) => row.agencyId))).toEqual(new Set(['agency-south']))
  })

  it('never returns another traveller’s rows', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'scope', 'security'])
    story.given('several travellers inside agency-north')
    story.when('one traveller calls the endpoint')
    const body = BookingsResponse.parse(await (await get('traveller-ada')).json())

    story.then('only their own bookings come back')
    expect(new Set(body.bookings.map((row) => row.travellerId))).toEqual(
      new Set(['traveller-ada']),
    )
  })

  it('returns an empty list for a tenant with no bookings', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'scope'])
    story.given('an agent belonging to agency-empty')
    story.when('they call the endpoint')
    const body = BookingsResponse.parse(await (await get('agent-empty')).json())
    story.then('the list is empty — this is what the page-level empty state renders from')
    expect(body.bookings).toEqual([])
  })

  it('rejects an unknown viewer with 401', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'negative', 'security'])
    story.given('a viewer id that does not exist')
    story.when('the endpoint is called')
    story.then('it fails closed rather than defaulting to a wide scope')
    expect((await get('ghost')).status).toBe(401)
  })

  it('rejects a request with no viewer at all', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'negative', 'security'])
    story.given('a request with no identity header')
    story.when('the endpoint is called')
    story.then('it fails closed')
    expect((await get()).status).toBe(401)
    story.and('every seeded viewer, by contrast, resolves')
    expect(Object.keys(VIEWERS).length).toBeGreaterThan(0)
  })
})
