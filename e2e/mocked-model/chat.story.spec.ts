import { expect, test } from '@playwright/test'
import { story } from 'executable-stories-playwright'
import { bookingReply, weatherReply } from '../../src/msw/ui-stream'
import { expectNoSeriousA11yViolations } from '../a11y'
import { ask, mockChat, mockChatError } from '../helpers'

// EXECUTABLE STORY TIER, capability 1: the model boundary replaced.
//
// Browser, router, app code and the chat surface run for real. /api/chat
// returns an authored stream, so these specs prove the journey up to that
// seam. The specs in e2e/full/ replace nothing and carry the full-stack claim;
// these carry the UI-behaviour claim.
//
// You cannot assert a live model word for word, so pinning "72°F and sunny"
// needs an authored stream. tests/integration/chat-agent.mock-model.story.test.ts
// owns orchestration.
//
// No model, no API key, no network. Each test maps to a Linear story.
test.describe('Chat journeys — model boundary replaced', () => {
  test('user asks for the weather and gets a streamed answer with a tool card', async ({
    page,
  }, testInfo) => {
    story.init(testInfo, { ticket: 'ENG-101', tags: ['e2e', 'mock', 'weather'] })

    story.given('the chat page with /api/chat mocked to a weather reply')
    await mockChat(
      page,
      weatherReply({
        location: 'Lisbon',
        temperature: 72,
        condition: 'Sunny',
        text: 'It is 72°F and sunny in Lisbon.',
      }),
    )
    await page.goto('/')

    story.when('the user asks what to pack for Lisbon this weekend')
    await ask(page, 'What will the weather be like in Lisbon this weekend, and what should I pack?')

    story.then('the assistant answers and the weather tool ran')
    await expect(page.getByText(/72°F and sunny/i)).toBeVisible()
    const toolCard = page.getByRole('button', { name: /weather.*Completed/i })
    await expect(toolCard).toBeVisible()

    story.and('the completed tool card shows the fetched result')
    // A card that arrives complete opens itself; clicking would collapse it.
    await expect(toolCard).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByText(/Lisbon: 72°F/i)).toBeVisible()

    await expectNoSeriousA11yViolations(page, testInfo, 'weather-journey')
  })

  test('user asks about budget and gets a booking tool quote', async ({ page }, testInfo) => {
    story.init(testInfo, { ticket: 'ENG-103', tags: ['e2e', 'mock', 'booking'] })

    story.given('the chat page with /api/chat mocked to a booking reply')
    await mockChat(
      page,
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
    await page.goto('/')

    story.when('the user asks whether the route fits the budget')
    await ask(page, 'Can I get from London to Lisbon on a £500 budget?')

    story.then('the booking answer and tool card are visible')
    await expect(page.getByText(/fits inside a £500 weekend budget/i)).toBeVisible()
    const toolCard = page.getByRole('button', { name: /booking.*Completed/i })
    await expect(toolCard).toBeVisible()
  })

  test('a provider failure shows a graceful error', async ({ page }, testInfo) => {
    story.init(testInfo, { ticket: 'ENG-102', tags: ['e2e', 'mock', 'error'] })

    story.given('the /api/chat boundary mocked to fail with HTTP 500')
    await mockChatError(page, 500)
    await page.goto('/')

    story.when('the user sends a message')
    await ask(page, 'hello there')

    story.then('a graceful error banner is shown')
    await expect(page.getByTestId('chat-error')).toBeVisible()
  })
})
