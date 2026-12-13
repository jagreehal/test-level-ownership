import { Hono } from 'hono'
import { createAgentUIStreamResponse } from 'ai'
import type { ChatUIMessage } from '../tools'
import { createChatAgent } from './agent'
import { createRequestLogger } from './logger'
import { routeTripRequest } from './router'
import { listBookings, listTravellers, resolveViewer } from './bookings-store'
import { ollama } from 'ai-sdk-ollama'

/**
 * The Hono API. Mounted at `/api` in dev (vite middleware) and prod
 * (src/server/node.ts). Routes use their full `/api/...` paths so the same app
 * serves both without prefix juggling.
 */
export const api = new Hono()

api.get('/api/health', (c) => c.json({ status: 'ok' }))

/**
 * The bookings index feed. Returns every row the viewer may see and nothing
 * else — scope is enforced here, not in the query string, so a client cannot
 * widen it by asking. Search / sort / pagination are deliberately absent: they
 * are pure functions over these rows (src/lib/bookings.ts) owned by the unit
 * tier.
 *
 * Viewer identity arrives on `x-viewer-id` purely so the demo can switch roles
 * without an auth stack. A real product reads it from a verified session.
 */
api.get('/api/bookings', (c) => {
  const viewer = resolveViewer(c.req.header('x-viewer-id'))
  if (!viewer) return c.json({ error: 'unknown viewer' }, 401)
  return c.json({ viewer, bookings: listBookings(viewer) })
})

/**
 * Travellers index feed. Same scope contract as /api/bookings — search / sort /
 * pagination stay pure client functions so a second entity does not push table
 * mechanics into the network (or into a second browser suite).
 */
api.get('/api/travellers', (c) => {
  const viewer = resolveViewer(c.req.header('x-viewer-id'))
  if (!viewer) return c.json({ error: 'unknown viewer' }, 401)
  return c.json({ viewer, travellers: listTravellers(viewer) })
})

api.post('/api/chat', async (c) => {
  const reqLog = createRequestLogger(c.req.raw, { route: '/api/chat' })
  try {
    const { messages } = await c.req.json<{ messages: ChatUIMessage[] }>()
    const latestUserText = [...messages]
      .reverse()
      .find((message) => message.role === 'user')
      ?.parts.filter((part) => part.type === 'text')
      .map((part) => ('text' in part ? part.text : ''))
      .join('')
      .trim()

    const route = await routeTripRequest(latestUserText ?? '', { model: ollama('llama3.2') })
    const agent = createChatAgent(ollama('llama3.2'), route.category)

    reqLog.info({ messageCount: messages.length, lastRole: messages.at(-1)?.role }, 'chat.request')
    reqLog.info({ route: route.category, reasoning: route.reasoning }, 'chat.route')
    return await createAgentUIStreamResponse({ agent, uiMessages: messages })
  } catch (error) {
    reqLog.error({ err: String(error) }, 'chat.error')
    throw error
  }
})

export default api
