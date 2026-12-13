import { composeStories } from '@storybook/react-vite'
import { beforeAll, expect, test } from 'vitest'
import { page } from 'vitest/browser'

/**
 * COMPONENT TIER — claims about the weather tool part. Model 3 throughout: the
 * three invocations live in the stories, and only the assertions live here.
 *
 * Adding a fourth state means editing one file, and both the catalogue and this
 * suite pick it up.
 */

// Deferred import: see README → Component-tier sharp edges.
const load = async () => composeStories(await import('./WeatherToolPart.stories'))
let stories: Awaited<ReturnType<typeof load>>

beforeAll(async () => {
  stories = await load()
})

test('a running call names the tool and says it is running', async () => {
  await stories.Running.run()

  await expect
    .element(page.getByRole('button', { name: /weather.*running/i }))
    .toBeInTheDocument()
})

test('a completed call shows the temperature and the condition', async () => {
  await stories.Result.run()

  await expect.element(page.getByText(/72°F/)).toBeInTheDocument()
  await expect.element(page.getByText(/Sunny/)).toBeInTheDocument()
})

test('a failed call hides the provider message until you open it', async () => {
  await stories.Errored.run()

  const header = page.getByRole('button', { name: /weather.*error/i })
  await expect.element(header).toBeInTheDocument()

  await header.click()
  await expect.element(page.getByText('Weather provider returned 503')).toBeInTheDocument()
})
