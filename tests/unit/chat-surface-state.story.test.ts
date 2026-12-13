import { story } from 'executable-stories-vitest'
import { describe, expect, it } from 'vitest'
import {
  canSubmit,
  chatSurfaceReduce,
  initialChatSurfaceState,
  isBusy,
  showError,
  showSuggestions,
  submitButtonStatus,
  type ChatSurfaceAction,
  type ChatSurfaceState,
} from '../../src/lib/chat-surface'

// UNIT TIER — the chat surface's composer / phase rules.
//
// Same job as list-index: interaction invariants that feel like they need a
// browser (double-submit while streaming, empty send, draft clear) become
// millisecond assertions here instead of Playwright retries.

const run = (state: ChatSurfaceState, ...actions: ChatSurfaceAction[]) =>
  actions.reduce((s, action) => chatSurfaceReduce(s, action).state, state)

describe('Chat surface composer (unit)', () => {
  it('rejects an empty submit', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('an empty draft')
    const state = initialChatSurfaceState()

    story.when('submit is requested')
    const { state: next, effect } = chatSurfaceReduce(state, { type: 'submitRequested' })

    story.then('nothing is sent and the draft stays empty')
    expect(effect).toEqual({ type: 'rejected', reason: 'empty' })
    expect(next).toBe(state)
    expect(canSubmit(state)).toBe(false)
  })

  it('clears the draft when submit is accepted', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    story.given('a draft ready to send')
    const state = run(initialChatSurfaceState(), {
      type: 'draftChanged',
      value: '  Weather in Lisbon?  ',
    })

    story.when('submit is requested')
    const { state: next, effect } = chatSurfaceReduce(state, { type: 'submitRequested' })

    story.then('the trimmed text is sent and the draft is cleared')
    expect(effect).toEqual({ type: 'send', text: 'Weather in Lisbon?' })
    expect(next.draft).toBe('')
  })

  /**
   * THE REGRESSION THIS MODULE EXISTS TO WARN ABOUT.
   *
   * A second submit (or a suggestion click) while the stream is in flight used
   * to depend only on a disabled button — never asserted. Own the busy guard
   * here so double-send is a unit failure, not a production incident.
   */
  it('rejects submit while busy (double-send guard)', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'regression'])
    story.given('a draft and a stream already in flight')
    const state = run(
      initialChatSurfaceState(),
      { type: 'draftChanged', value: 'second message' },
      { type: 'statusSynced', status: 'streaming', hasMessages: true, hasError: false },
    )
    expect(isBusy(state)).toBe(true)
    expect(canSubmit(state)).toBe(false)

    story.when('submit is requested anyway')
    const { state: next, effect } = chatSurfaceReduce(state, { type: 'submitRequested' })

    story.then('the send is rejected as busy and the draft is preserved')
    expect(effect).toEqual({ type: 'rejected', reason: 'busy' })
    expect(next.draft).toBe('second message')
  })

  it('rejects a suggestion while busy', async ({ task }) => {
    story.init(task)
    story.tag(['unit', 'regression'])
    const state = run(initialChatSurfaceState(), {
      type: 'statusSynced',
      status: 'submitted',
      hasMessages: false,
      hasError: false,
    })

    const { effect } = chatSurfaceReduce(state, {
      type: 'suggestionPicked',
      text: 'Weather in Lisbon?',
    })
    expect(effect).toEqual({ type: 'rejected', reason: 'busy' })
  })

  it('accepts a suggestion when ready', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    const state = initialChatSurfaceState()
    const { state: next, effect } = chatSurfaceReduce(state, {
      type: 'suggestionPicked',
      text: 'Weather in Lisbon?',
    })
    expect(effect).toEqual({ type: 'send', text: 'Weather in Lisbon?' })
    expect(next.draft).toBe('')
  })
})

describe('Chat surface phase helpers (unit)', () => {
  it('preserves submitted vs streaming on the submit button', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    const submitted = run(initialChatSurfaceState(), {
      type: 'statusSynced',
      status: 'submitted',
      hasMessages: true,
      hasError: false,
    })
    const streaming = run(initialChatSurfaceState(), {
      type: 'statusSynced',
      status: 'streaming',
      hasMessages: true,
      hasError: false,
    })

    story.then('the button status is not collapsed to a single busy value')
    expect(submitButtonStatus(submitted)).toBe('submitted')
    expect(submitButtonStatus(streaming)).toBe('streaming')
  })

  it('shows suggestions only when empty and not busy', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    expect(showSuggestions(initialChatSurfaceState())).toBe(true)

    const withMessages = run(initialChatSurfaceState(), {
      type: 'statusSynced',
      status: 'ready',
      hasMessages: true,
      hasError: false,
    })
    expect(showSuggestions(withMessages)).toBe(false)

    const busyEmpty = run(initialChatSurfaceState(), {
      type: 'statusSynced',
      status: 'streaming',
      hasMessages: false,
      hasError: false,
    })
    expect(showSuggestions(busyEmpty)).toBe(false)
  })

  it('shows the error banner when the SDK reports an error', async ({ task }) => {
    story.init(task)
    story.tag('unit')
    const erred = run(initialChatSurfaceState(), {
      type: 'statusSynced',
      status: 'error',
      hasMessages: true,
      hasError: true,
    })
    expect(showError(erred)).toBe(true)
    expect(submitButtonStatus(erred)).toBe('error')
  })
})
