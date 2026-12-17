import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { TooltipProvider } from '@/components/ui/tooltip'
import type { ChatScenario } from '@/msw/handlers'
import { chatHandler } from '@/msw/handlers'
import { worker } from '@/msw/browser'
import Chat from './Chat'
import { placeholder, questions } from './Chat.test-data'

/**
 * COMPONENT TIER — claims about the chat surface. Chat.stories.tsx shows the
 * same states; this file reaches each one itself and asserts on it. MSW answers
 * /api/chat, so there is no real network and no Ollama.
 */

// A reply streams in, so give it longer than the default poll.
const STREAM = { timeout: 6000 }

const renderChat = async (scenario?: ChatScenario) => {
  if (scenario) {
    worker.use(chatHandler(scenario))
  }

  await render(<Chat />, { wrapper: TooltipProvider })
}

const ask = async (text: string) => {
  await userEvent.fill(page.getByPlaceholder(placeholder), text)
  await userEvent.keyboard('{Enter}')
}

test('an empty conversation invites the first question', async () => {
  await renderChat()

  await expect.element(page.getByText('Plan a trip conversation')).toBeInTheDocument()
  await expect
    .element(
      page.getByText(
        'Ask about weather, budget, or city advice, or pick a trip-planning suggestion below.',
      ),
    )
    .toBeInTheDocument()
})

test('a general question gets a text reply', async () => {
  await renderChat('general')

  await ask(questions.food)

  await expect.element(page.getByText(/Alfama|sardines|nata/i).first(), STREAM).toBeInTheDocument()
})

test('a suggestion starts the conversation', async () => {
  await renderChat('weather')

  await userEvent.click(page.getByText(questions.weather))

  await expect.element(page.getByText(/72°F and sunny/i).first(), STREAM).toBeInTheDocument()
})

test('a weather question answers and shows a completed weather tool', async () => {
  await renderChat('weather')

  await ask(questions.weather)

  await expect.element(page.getByText(/72°F and sunny/i).first(), STREAM).toBeInTheDocument()
  await expect
    .element(page.getByRole('button', { name: /weather.*completed/i }), STREAM)
    .toBeInTheDocument()
})

test('a budget question answers and shows a completed booking tool', async () => {
  await renderChat('booking')

  await ask(questions.budget)

  await expect
    .element(page.getByText(/fits inside a £500 weekend budget/i).first(), STREAM)
    .toBeInTheDocument()
  await expect
    .element(page.getByRole('button', { name: /booking.*completed/i }), STREAM)
    .toBeInTheDocument()
})

test('a provider failure shows the chat error', async () => {
  await renderChat('error')

  await ask(questions.hello)

  await expect.element(page.getByTestId('chat-error'), STREAM).toBeInTheDocument()
})
