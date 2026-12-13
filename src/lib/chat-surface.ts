/**
 * Chat surface state machine — composer + phase rules for the concierge UI.
 * Pure reducer, no DOM, no network, no AI SDK. UNIT tier owns it.
 *
 * ## Why this is a reducer
 *
 * `useChat` owns messages and the real stream. What used to hide in Chat.tsx as
 * ad-hoc `useState` + `isBusy` was the interesting bit: when submit is allowed,
 * whether a suggestion may fire while streaming, whether the draft clears, and
 * whether the submit button status preserves `submitted` vs `streaming`.
 *
 * Those are state transitions. Expressed as a reducer they are unit assertions.
 * Left implicit in the component they only show up as flaky browser behaviour
 * (or never get tested at all).
 *
 * Mirror of list-index.ts for the chat surface — see AGENTS.md.
 */

export type ChatSdkStatus = 'ready' | 'submitted' | 'streaming' | 'error'

export interface ChatSurfaceState {
  draft: string
  /** Latest status synced from the AI SDK `useChat` hook. */
  status: ChatSdkStatus
  /** Whether the conversation has any messages (drives suggestion visibility). */
  hasMessages: boolean
  /** SDK error present — drives the error banner. */
  hasError: boolean
}

export type ChatSurfaceAction =
  | { type: 'draftChanged'; value: string }
  | { type: 'statusSynced'; status: ChatSdkStatus; hasMessages: boolean; hasError: boolean }
  | { type: 'submitRequested' }
  | { type: 'suggestionPicked'; text: string }

export type ChatSurfaceEffect =
  | { type: 'send'; text: string }
  | { type: 'rejected'; reason: 'empty' | 'busy' }

export function initialChatSurfaceState(
  overrides: Partial<ChatSurfaceState> = {},
): ChatSurfaceState {
  return {
    draft: '',
    status: 'ready',
    hasMessages: false,
    hasError: false,
    ...overrides,
  }
}

export function isBusy(state: ChatSurfaceState): boolean {
  return state.status === 'submitted' || state.status === 'streaming'
}

export function canSubmit(state: ChatSurfaceState): boolean {
  return state.draft.trim().length > 0 && !isBusy(state)
}

export function showSuggestions(state: ChatSurfaceState): boolean {
  return !state.hasMessages && !isBusy(state)
}

export function showError(state: ChatSurfaceState): boolean {
  return state.hasError
}

/**
 * Preserve submitted vs streaming so the submit control can show the right
 * affordance. Collapsing both to "streaming" loses the submitted phase.
 */
export function submitButtonStatus(
  state: ChatSurfaceState,
): 'ready' | 'submitted' | 'streaming' | 'error' {
  if (state.hasError) return 'error'
  if (state.status === 'submitted') return 'submitted'
  if (state.status === 'streaming') return 'streaming'
  return 'ready'
}

/**
 * Apply an action. Returns next state plus an optional effect the component
 * must perform (e.g. call `sendMessage`). Effects keep the reducer pure —
 * it never calls the network itself.
 */
export function chatSurfaceReduce(
  state: ChatSurfaceState,
  action: ChatSurfaceAction,
): { state: ChatSurfaceState; effect?: ChatSurfaceEffect } {
  switch (action.type) {
    case 'draftChanged':
      return { state: { ...state, draft: action.value } }

    case 'statusSynced':
      return {
        state: {
          ...state,
          status: action.status,
          hasMessages: action.hasMessages,
          hasError: action.hasError,
        },
      }

    /**
     * THE INVARIANT THAT MATTERS: empty and busy submits are rejected.
     * Without this guard, a double-click or a suggestion click mid-stream
     * fires a second send. Teams "fix" that with disabled buttons alone —
     * which is not asserted anywhere — instead of owning the rule here.
     */
    case 'submitRequested': {
      const text = state.draft.trim()
      if (!text) return { state, effect: { type: 'rejected', reason: 'empty' } }
      if (isBusy(state)) return { state, effect: { type: 'rejected', reason: 'busy' } }
      return {
        state: { ...state, draft: '' },
        effect: { type: 'send', text },
      }
    }

    case 'suggestionPicked': {
      const text = action.text.trim()
      if (!text) return { state, effect: { type: 'rejected', reason: 'empty' } }
      if (isBusy(state)) return { state, effect: { type: 'rejected', reason: 'busy' } }
      return {
        state,
        effect: { type: 'send', text },
      }
    }

    default: {
      const _exhaustive: never = action
      return _exhaustive
    }
  }
}
