import { story } from 'executable-stories-vitest'
import { http, HttpResponse } from 'msw/http'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { TravellersResponse, fetchTravellers } from '../../src/client/travellers-client'
import { api } from '../../src/server/api'
import { TRAVELLERS_WITH_COUNTS } from '../../src/server/bookings-store'

// INTEGRATION TIER — travellers boundary. Lean mirror of bookings-api tests:
// client parse against MSW, scope against the real handler. No search/sort/
// pagination over the wire.

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const WIRE_OK = {
  viewer: { id: 'agent-north', role: 'agent', agencyId: 'agency-north' },
  travellers: [
    {
      id: 'traveller-ada',
      name: 'Ada Okonkwo',
      agencyId: 'agency-north',
      bookingCount: 13,
    },
  ],
}

describe('Travellers client (integration · MSW)', () => {
  it('parses a successful response into typed rows', async ({ task }) => {
    story.init(task)
    story.tag('integration')
    server.use(http.get('*/api/travellers', () => HttpResponse.json(WIRE_OK)))
    const result = await fetchTravellers('agent-north', { baseUrl: 'http://localhost' })
    expect(result.travellers.map((row) => row.name)).toEqual(['Ada Okonkwo'])
  })

  it('sends the viewer identity as a header', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'contract'])
    // The handler answers 401 without the header, as the real endpoint does.
    server.use(
      http.get('*/api/travellers', ({ request }) =>
        request.headers.get('x-viewer-id') === 'agent-north'
          ? HttpResponse.json(WIRE_OK)
          : new HttpResponse(null, { status: 401 }),
      ),
    )
    const result = await fetchTravellers('agent-north', { baseUrl: 'http://localhost' })
    expect(result.travellers).toHaveLength(1)
  })

  it('the mock honours the boundary contract (anti-drift)', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'contract'])
    expect(() => TravellersResponse.parse(WIRE_OK)).not.toThrow()
  })

  it('maps an unknown viewer to a clear failure', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'negative'])
    server.use(http.get('*/api/travellers', () => new HttpResponse('no', { status: 401 })))
    await expect(fetchTravellers('nobody', { baseUrl: 'http://localhost' })).rejects.toThrow(
      /Unknown viewer/,
    )
  })
})

describe('Travellers endpoint scope (integration · real handler)', () => {
  const get = (viewerId?: string) =>
    api.request('/api/travellers', {
      headers: viewerId ? { 'x-viewer-id': viewerId } : {},
    })

  it('gives an admin every traveller', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'scope'])
    const body = TravellersResponse.parse(await (await get('admin-root')).json())
    expect(body.travellers).toHaveLength(TRAVELLERS_WITH_COUNTS.length)
  })

  it('never returns another agency’s travellers to an agent', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'scope', 'security'])
    const body = TravellersResponse.parse(await (await get('agent-south')).json())
    expect(body.travellers).toHaveLength(2)
    expect(new Set(body.travellers.map((row) => row.agencyId))).toEqual(new Set(['agency-south']))
  })

  it('returns an empty list for a tenant with no travellers', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'scope'])
    const body = TravellersResponse.parse(await (await get('agent-empty')).json())
    expect(body.travellers).toEqual([])
  })

  it('rejects an unknown viewer with 401', async ({ task }) => {
    story.init(task)
    story.tag(['integration', 'negative', 'security'])
    expect((await get('ghost')).status).toBe(401)
  })
})
