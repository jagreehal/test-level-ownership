import { composeStories } from '@storybook/react-vite'
import { beforeAll, expect, test } from 'vitest'
import { page } from 'vitest/browser'

/**
 * COMPONENT TIER — claims about the booking tool part. Model 3, as with the
 * weather part next door.
 */

// Deferred import: see README → Component-tier sharp edges.
const load = async () => composeStories(await import('./BookingToolPart.stories'))
let stories: Awaited<ReturnType<typeof load>>

beforeAll(async () => {
  stories = await load()
})

test('a running call names the tool and says it is running', async () => {
  await stories.Running.run()

  await expect
    .element(page.getByRole('button', { name: /booking.*running/i }))
    .toBeInTheDocument()
})

test('a completed quote shows the route and whether it fits', async () => {
  await stories.Result.run()

  await expect.element(page.getByText(/London to Lisbon: flight/i)).toBeInTheDocument()
  await expect.element(page.getByText(/Within budget/i)).toBeInTheDocument()
})

test('a failed quote hides the reason until you open it', async () => {
  await stories.Errored.run()

  const header = page.getByRole('button', { name: /booking.*error/i })
  await expect.element(header).toBeInTheDocument()

  await header.click()
  await expect
    .element(page.getByText('Booking quote could not be calculated'))
    .toBeInTheDocument()
})
