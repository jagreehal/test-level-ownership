import type { Meta, StoryObj } from '@storybook/react-vite'
import type { WeatherToolInvocation } from '@/tools'
import { WeatherToolPart } from './chat-tool-parts'

/**
 * COMPONENT TIER — the variation matrix for ONE surface.
 *
 * WeatherToolPart is a prop-driven leaf: hand it a tool invocation and it
 * renders. No network, no router, no state of its own.
 *
 * Running, result and error are product states, so they live here where a
 * designer or a product owner can open them. The claims about them live in
 * WeatherToolPart.test.tsx, which composes these same stories rather than
 * declaring a second copy of each invocation. That split is README → Where the claim lives.
 */
const meta = {
  title: 'Chat/WeatherToolPart',
  component: WeatherToolPart,
} satisfies Meta<typeof WeatherToolPart>

export default meta
type Story = StoryObj<typeof meta>

const invocation = (i: WeatherToolInvocation) => ({ invocation: i })

export const Running: Story = {
  args: invocation({
    type: 'tool-weather',
    toolCallId: 'c1',
    state: 'input-available',
    input: { location: 'San Francisco' },
  } as WeatherToolInvocation),
}

export const Result: Story = {
  args: invocation({
    type: 'tool-weather',
    toolCallId: 'c1',
    state: 'output-available',
    input: { location: 'San Francisco' },
    output: { location: 'San Francisco', temperature: 72, condition: 'Sunny' },
  } as WeatherToolInvocation),
}

export const Errored: Story = {
  args: invocation({
    type: 'tool-weather',
    toolCallId: 'c1',
    state: 'output-error',
    input: { location: 'Atlantis' },
    errorText: 'Weather provider returned 503',
  } as WeatherToolInvocation),
}
