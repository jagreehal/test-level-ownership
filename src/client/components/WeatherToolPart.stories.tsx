import type { Meta, StoryObj } from '@storybook/react-vite'
import { WeatherToolPart } from './chat-tool-parts'
import { errored, result, running } from './WeatherToolPart.test-data'

/**
 * COMPONENT TIER — the states of one surface, for people to open.
 *
 * WeatherToolPart is a prop-driven leaf: hand it a tool invocation and it
 * renders. The invocations live in WeatherToolPart.test-data.ts, and
 * WeatherToolPart.test.tsx renders the same ones to make its claims.
 * See README → Where the claim lives.
 */
const meta = {
  title: 'Chat/WeatherToolPart',
  component: WeatherToolPart,
} satisfies Meta<typeof WeatherToolPart>

export default meta
type Story = StoryObj<typeof meta>

export const Running: Story = { args: { invocation: running } }

export const Result: Story = { args: { invocation: result } }

export const Errored: Story = { args: { invocation: errored } }
