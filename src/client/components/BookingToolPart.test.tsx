import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { BookingToolPart } from './chat-tool-parts'
import { errored, result, running } from './BookingToolPart.test-data'

/**
 * COMPONENT TIER — claims about the booking tool part, rendered from the same
 * test data the stories show.
 */

test('a running call names the tool and says it is running', async () => {
  await render(<BookingToolPart invocation={running} />)

  await expect
    .element(page.getByRole('button', { name: /booking.*running/i }))
    .toBeInTheDocument()
})

test('a completed quote shows the route and whether it fits', async () => {
  await render(<BookingToolPart invocation={result} />)

  await expect.element(page.getByText(/London to Lisbon: flight/i)).toBeInTheDocument()
  await expect.element(page.getByText(/Within budget/i)).toBeInTheDocument()
})

test('a failed quote hides the reason until you open it', async () => {
  await render(<BookingToolPart invocation={errored} />)

  const header = page.getByRole('button', { name: /booking.*error/i })
  await expect.element(header).toBeInTheDocument()

  await header.click()
  await expect
    .element(page.getByText('Booking quote could not be calculated'))
    .toBeInTheDocument()
})
