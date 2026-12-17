import type { Meta, StoryObj } from '@storybook/react-vite'
import { userEvent, within } from 'storybook/test'
import { chatHandler } from '@/msw/handlers'
import Chat from './Chat'
import { placeholder, questions } from './Chat.test-data'

/**
 * COMPONENT TIER — the composed chat surface, for people to open.
 *
 * Chat composes many leaves and owns the data wiring via useChat. MSW stands
 * in for /api/chat, so there is no navigation, no real network and no Ollama.
 *
 * Each `play` asks a question and stops: it reaches the state so a person can
 * watch the reply stream in. None of them asserts. Chat.test.tsx renders Chat
 * with the same MSW handlers, asks the same questions from Chat.test-data.ts,
 * and makes the claims. Clicking a suggestion looks the same as asking, so that
 * behaviour has a test and no story.
 * See README → Where the claim lives.
 */
const meta = {
  title: 'Chat/Chat',
  component: Chat,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Chat>

export default meta
type Story = StoryObj<typeof meta>

// Fill and press Enter, the same steps Chat.test.tsx takes.
async function ask(canvasElement: HTMLElement, text: string) {
  await userEvent.type(within(canvasElement).getByPlaceholderText(placeholder), text)
  await userEvent.keyboard('{Enter}')
}

export const Empty: Story = {}

export const TextReply: Story = {
  parameters: { msw: { handlers: [chatHandler('general')] } },
  play: ({ canvasElement }) => ask(canvasElement, questions.food),
}

export const WeatherJourney: Story = {
  parameters: { msw: { handlers: [chatHandler('weather')] } },
  play: ({ canvasElement }) => ask(canvasElement, questions.weather),
}

export const BudgetJourney: Story = {
  parameters: { msw: { handlers: [chatHandler('booking')] } },
  play: ({ canvasElement }) => ask(canvasElement, questions.budget),
}

export const ProviderError: Story = {
  parameters: { msw: { handlers: [chatHandler('error')] } },
  play: ({ canvasElement }) => ask(canvasElement, questions.hello),
}
