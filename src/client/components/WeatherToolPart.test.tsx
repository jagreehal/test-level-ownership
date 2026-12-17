import { assert, asyncProperty, constantFrom, integer, stringMatching } from 'fast-check'
import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { WeatherToolPart } from './chat-tool-parts'
import { errored, result, running } from './WeatherToolPart.test-data'

/**
 * COMPONENT TIER — claims about the weather tool part. The stories show these
 * states; this file renders the same test data and asserts on them.
 */

test('a running call names the tool and says it is running', async () => {
  await render(<WeatherToolPart invocation={running} />)

  await expect
    .element(page.getByRole('button', { name: /weather.*running/i }))
    .toBeInTheDocument()
})

test('a completed call shows the temperature and the condition', async () => {
  await render(<WeatherToolPart invocation={result} />)

  await expect.element(page.getByText(/72°F/)).toBeInTheDocument()
  await expect.element(page.getByText(/Sunny/)).toBeInTheDocument()
})

test('a failed call hides the provider message until you open it', async () => {
  await render(<WeatherToolPart invocation={errored} />)

  const header = page.getByRole('button', { name: /weather.*error/i })
  await expect.element(header).toBeInTheDocument()

  await header.click()
  await expect.element(page.getByText('Weather provider returned 503')).toBeInTheDocument()
})

/**
 * The tests above pin three named states. These state a rule for any call the
 * tool can return, and let fast-check search for one that breaks it. A browser
 * render costs milliseconds, so a few dozen runs stay cheap.
 */
const location = stringMatching(/^[A-Z][a-z]{2,11}( [A-Z][a-z]{2,11})?$/)
const RUNS = { numRuns: 25 }

test('any completed call shows its location, temperature and condition', async () => {
  await assert(
    asyncProperty(
      location,
      integer({ min: -40, max: 130 }),
      constantFrom('Sunny', 'Cloudy', 'Rain', 'Snow', 'Fog'),
      async (place, temperature, condition) => {
        const screen = await render(
          <WeatherToolPart
            invocation={{
              toolCallId: 'c1',
              state: 'output-available',
              input: { location: place },
              output: { location: place, temperature, condition },
            }}
          />,
        )

        await expect
          .element(screen.getByText(`${place}: ${temperature}°F, ${condition}`))
          .toBeVisible()
        await screen.unmount()
      },
    ),
    RUNS,
  )
})

test('any failed call keeps its error text hidden until you open it', async () => {
  await assert(
    asyncProperty(
      location,
      stringMatching(/^[A-Z][a-z]{3,10}( [a-z]{2,10}){1,4}$/),
      async (place, errorText) => {
        const screen = await render(
          <WeatherToolPart
            invocation={{ toolCallId: 'c1', state: 'output-error', input: { location: place }, errorText }}
          />,
        )

        await expect.element(screen.getByText(errorText)).not.toBeVisible()
        await screen.getByRole('button', { name: /weather.*error/i }).click()
        await expect.element(screen.getByText(errorText)).toBeVisible()
        await screen.unmount()
      },
    ),
    RUNS,
  )
})
