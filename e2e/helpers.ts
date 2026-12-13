import type { Page } from '@playwright/test'
import { toSse, type UIChunk, UI_STREAM_HEADERS } from '../src/msw/ui-stream'

/** Intercept /api/chat and return a hand-authored UI message stream. */
export async function mockChat(page: Page, chunks: UIChunk[]) {
  await page.route('**/api/chat', async (route) => {
    await route.fulfill({ status: 200, headers: UI_STREAM_HEADERS, body: toSse(chunks) })
  })
}

/** Intercept /api/chat and fail, to exercise the error path. */
export async function mockChatError(page: Page, status = 500) {
  await page.route('**/api/chat', (route) =>
    route.fulfill({ status, contentType: 'text/plain', body: 'boom' }),
  )
}

/** Type a prompt and submit it. */
export async function ask(page: Page, text: string) {
  await page.getByPlaceholder('Ask about a trip, route, budget, or destination…').fill(text)
  await page.locator('button[type="submit"]').click()
}
