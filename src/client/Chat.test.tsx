import { composeStories } from '@storybook/react-vite'
import { beforeAll, expect, test } from 'vitest'
import { page } from 'vitest/browser'

/**
 * COMPONENT TIER — the one Chat claim that does not need an interaction.
 *
 * The other five states of this surface keep their `play` functions in
 * Chat.stories.tsx, because a streamed reply arriving is worth replaying by
 * eye. This one is static copy, so README → Where the claim lives puts it here.
 *
 * Run the conversations with `pnpm test:storybook`.
 */

// Deferred import: see README → Component-tier sharp edges.
const load = async () => composeStories(await import('./Chat.stories'))
let stories: Awaited<ReturnType<typeof load>>

beforeAll(async () => {
  stories = await load()
})

test('an empty conversation invites the first question', async () => {
  await stories.Empty.run()

  await expect.element(page.getByText('Plan a trip conversation')).toBeInTheDocument()
  await expect
    .element(
      page.getByText(
        'Ask about weather, budget, or city advice, or pick a trip-planning suggestion below.',
      ),
    )
    .toBeInTheDocument()
})
