import { story } from 'executable-stories-vitest'
import { describe, expect, it } from 'vitest'
import { getMessageText, hasToolCall } from '../../src/lib/messages'

describe('Message helpers (unit)', () => {
  it('joins the text parts of a message', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('a message with two text parts and a tool part')
    const message = {
      role: 'assistant',
      parts: [
        { type: 'text', text: 'It is ' },
        { type: 'tool-weather' },
        { type: 'text', text: '72°F.' },
      ],
    }
    story.when('the text is extracted')
    story.then('only the text parts are concatenated')
    expect(getMessageText(message)).toBe('It is 72°F.')
  })

  it('detects tool calls', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.then('a message with a tool-* part reports a tool call')
    expect(hasToolCall({ parts: [{ type: 'tool-booking' }] })).toBe(true)
    expect(hasToolCall({ parts: [{ type: 'text', text: 'hi' }] })).toBe(false)
  })
})
