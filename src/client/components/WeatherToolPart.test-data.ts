import type { WeatherToolInvocation } from '@/tools'

/** The three states of a weather call. The stories show them; the tests render them. */
export const running: WeatherToolInvocation = {
  toolCallId: 'c1',
  state: 'input-available',
  input: { location: 'San Francisco' },
}

export const result: WeatherToolInvocation = {
  toolCallId: 'c1',
  state: 'output-available',
  input: { location: 'San Francisco' },
  output: { location: 'San Francisco', temperature: 72, condition: 'Sunny' },
}

export const errored: WeatherToolInvocation = {
  toolCallId: 'c1',
  state: 'output-error',
  input: { location: 'Atlantis' },
  errorText: 'Weather provider returned 503',
}
