import path from 'node:path'
import { expect, test } from '@playwright/test'
import { story } from 'executable-stories-playwright'
import { ask } from '../helpers'

// EXECUTABLE STORY TIER — Capability 2: HTTP replaced by a recording.
// Capture real /api/chat traffic once into a HAR, then replay it offline so the
// suite is fast and deterministic — and so a production bug can be reproduced
// from the exact response that caused it.
//
// The response bytes came from a real server, which does not run during
// replay. That gives more fidelity than an authored mock. Re-record when the
// endpoint changes.
//
//   Replay (default):  pnpm test:e2e
//   Record:            RECORD=1 pnpm test:e2e:record   (needs a live model)
const RECORD = process.env.RECORD === '1'
const fixtures = path.resolve('e2e/fixtures')

test.describe('Chat journeys — record & replay (HAR)', () => {
  test('reproduces a production bug from a recorded response', async ({ page }, testInfo) => {
    story.init(testInfo, { ticket: 'ENG-104', tags: ['e2e', 'har', 'regression'] })

    story.given('chat-bug.har — the response captured when /api/chat 500ed in production')
    await page.routeFromHAR(path.join(fixtures, 'chat-bug.har'), {
      url: '**/api/chat',
      notFound: 'abort',
    })
    await page.goto('/')

    story.when('the user sends the message that triggered the incident')
    await ask(page, 'What will the weather be like in Lisbon this weekend, and what should I pack?')

    story.then('the app degrades gracefully — the error banner appears instead of hanging')
    await expect(page.getByTestId('chat-error')).toBeVisible()
  })
})
