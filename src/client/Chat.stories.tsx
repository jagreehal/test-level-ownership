import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { chatHandler } from '@/msw/handlers'
import Chat from './Chat'

/**
 * COMPONENT TIER — the composed surface, and the one file in this repo that
 * keeps `play` functions on purpose.
 *
 * Chat is the "one giant component": it composes many leaves and owns the data
 * wiring via useChat. MSW stands in for /api/chat, so there is no navigation,
 * no real network and no Ollama.
 *
 * ## Why these stay MODEL 1 when everything else moved
 *
 * README → Where the claim lives keeps `play` where the interaction is the artefact. Every state
 * below is produced by asking a question and watching a reply stream in. You
 * cannot reach them by passing props, and the reason to open one is to watch it
 * happen. Move those claims into a test file and the catalogue is left with
 * five identical empty composers.
 *
 * `Empty` is the exception, and it went. It needs no interaction, and its claim
 * is about static copy, so it renders here and asserts in Chat.test.tsx.
 */
const meta = {
  title: 'Chat/Chat',
  component: Chat,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Chat>

export default meta
type Story = StoryObj<typeof meta>

async function ask(canvasElement: HTMLElement, text: string) {
  const canvas = within(canvasElement)
  const input = canvas.getByPlaceholderText('Ask about a trip, route, budget, or destination…')
  await userEvent.type(input, text)
  const submit = canvasElement.querySelector<HTMLButtonElement>('button[type="submit"]')
  await userEvent.click(submit!)
}

/** No interaction, so no `play`. The claim lives in Chat.test.tsx. */
export const Empty: Story = {}

export const TextReply: Story = {
  parameters: { msw: { handlers: [chatHandler('general')] } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await ask(canvasElement, 'What food should I try on my first night in Lisbon?')
    await expect(
      await canvas.findByText(/Alfama|sardines|nata/i, undefined, {
        timeout: 6000,
      }),
    ).toBeInTheDocument()
  },
}

export const SuggestionStartsConversation: Story = {
  parameters: { msw: { handlers: [chatHandler('weather')] } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(
      canvas.getByText('What will the weather be like in Lisbon this weekend, and what should I pack?'),
    )
    await expect(
      await canvas.findByText(/72°F and sunny/i, undefined, { timeout: 6000 }),
    ).toBeInTheDocument()
  },
}

export const WeatherJourney: Story = {
  parameters: { msw: { handlers: [chatHandler('weather')] } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await ask(canvasElement, 'What will the weather be like in Lisbon this weekend, and what should I pack?')
    await expect(
      await canvas.findByText(/72°F and sunny/i, undefined, { timeout: 6000 }),
    ).toBeInTheDocument()
    await expect(
      await canvas.findByRole('button', { name: /weather.*completed/i }, { timeout: 6000 }),
    ).toBeInTheDocument()
  },
}

export const BudgetJourney: Story = {
  parameters: { msw: { handlers: [chatHandler('booking')] } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await ask(canvasElement, 'Can I get from London to Lisbon on a £500 budget?')
    await expect(
      await canvas.findByText(/fits inside a £500 weekend budget/i, undefined, {
        timeout: 6000,
      }),
    ).toBeInTheDocument()
    await expect(
      await canvas.findByRole('button', { name: /booking.*completed/i }, { timeout: 6000 }),
    ).toBeInTheDocument()
  },
}

export const ProviderError: Story = {
  parameters: { msw: { handlers: [chatHandler('error')] } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await ask(canvasElement, 'hello')
    await expect(await canvas.findByTestId('chat-error', undefined, { timeout: 6000 })).toBeInTheDocument()
  },
}
