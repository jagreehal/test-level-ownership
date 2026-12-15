import {
  BookingToolPart,
  WeatherToolPart,
} from '@/client/components/chat-tool-parts'
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from '@/components/ai-elements/conversation'
import {
  Message,
  MessageContent,
  MessageResponse,
} from '@/components/ai-elements/message'
import {
  PromptInput,
  type PromptInputMessage,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from '@/components/ai-elements/prompt-input'
import { Suggestion, Suggestions } from '@/components/ai-elements/suggestion'
import {
  canSubmit,
  chatSurfaceReduce,
  initialChatSurfaceState,
  showError,
  showSuggestions,
  submitButtonStatus,
  type ChatSdkStatus,
  type ChatSurfaceAction,
} from '@/lib/chat-surface'
import type { ChatUIMessage } from '@/tools'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { CloudSun, Map, MessageSquare, PlaneTakeoff, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

const STARTER_PROMPTS = [
  'What will the weather be like in Lisbon this weekend, and what should I pack?',
  'Can I get from London to Lisbon on a £500 budget?',
  'What food should I try on my first night in Lisbon?',
] as const

const transport = new DefaultChatTransport({ api: '/api/chat' })

function ChatMessageParts({ message }: { message: ChatUIMessage }) {
  return message.parts.map((part, i) => {
    switch (part.type) {
      case 'text':
        return (
          <MessageResponse key={`${message.id}-${i}`}>
            {part.text}
          </MessageResponse>
        )
      case 'tool-weather':
        return <WeatherToolPart invocation={part} key={`${message.id}-${i}`} />
      case 'tool-booking':
        return <BookingToolPart invocation={part} key={`${message.id}-${i}`} />
      default:
        return null
    }
  })
}

export default function Chat() {
  const [surface, setSurface] = useState(initialChatSurfaceState)
  const surfaceRef = useRef(surface)
  surfaceRef.current = surface
  const { messages, sendMessage, status, error } = useChat<ChatUIMessage>({ transport })

  useEffect(() => {
    const { state: next } = chatSurfaceReduce(surfaceRef.current, {
      type: 'statusSynced',
      status: status as ChatSdkStatus,
      hasMessages: messages.length > 0,
      hasError: Boolean(error),
    })
    surfaceRef.current = next
    setSurface(next)
  }, [status, messages.length, error])

  /** Apply a reducer action once — never from inside a setState updater (Strict Mode would double-send). */
  const apply = useCallback(
    (action: ChatSurfaceAction) => {
      const { state: next, effect } = chatSurfaceReduce(surfaceRef.current, action)
      surfaceRef.current = next
      setSurface(next)
      if (effect?.type === 'send') {
        void sendMessage({ text: effect.text })
      }
    },
    [sendMessage],
  )

  const handleSubmit = useCallback(
    (message: PromptInputMessage) => {
      if (message.text !== surfaceRef.current.draft) {
        apply({ type: 'draftChanged', value: message.text })
      }
      apply({ type: 'submitRequested' })
    },
    [apply],
  )

  const handleSuggestionClick = useCallback(
    (suggestion: string) => {
      apply({ type: 'suggestionPicked', text: suggestion })
    },
    [apply],
  )

  return (
    <div className="flex h-[min(720px,calc(100dvh-12rem))] flex-col overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="flex items-center gap-2 border-b px-4 py-3">
        <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Sparkles className="size-4" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium leading-none">TripMate Concierge</p>
          <p className="text-muted-foreground truncate text-xs">
            Ollama · llama3.2 · routed weather, booking, and city-guidance specialists
          </p>
        </div>
      </div>

      <Conversation className="min-h-0 flex-1">
        <ConversationContent>
          {messages.length === 0 ? (
            <ConversationEmptyState
              description="Ask about weather, budget, or city advice, or pick a trip-planning suggestion below."
              icon={<MessageSquare className="size-12" />}
              title="Plan a trip conversation"
            />
          ) : (
            messages.map((message) => (
              <Message
                from={message.role}
                key={message.id}
                data-testid="message"
                data-role={message.role}
              >
                <MessageContent>
                  <ChatMessageParts message={message} />
                </MessageContent>
              </Message>
            ))
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      {showError(surface) && (
        <div
          role="alert"
          data-testid="chat-error"
          className="mx-4 mb-2 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          Something went wrong talking to the assistant. Please try again.
        </div>
      )}

      <div className="flex flex-col gap-3 border-t bg-muted/30 p-4">
        {showSuggestions(surface) && (
          <Suggestions>
            {STARTER_PROMPTS.map((prompt) => (
              <Suggestion
                key={prompt}
                onClick={handleSuggestionClick}
                suggestion={prompt}
              />
            ))}
          </Suggestions>
        )}

        <PromptInput onSubmit={handleSubmit}>
          <PromptInputTextarea
            onChange={(e) => apply({ type: 'draftChanged', value: e.currentTarget.value })}
            placeholder="Ask about a trip, route, budget, or destination…"
            value={surface.draft}
          />
          <PromptInputFooter>
            <div className="text-muted-foreground flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1">
                <CloudSun className="size-3.5" />
                weather
              </span>
              <span className="flex items-center gap-1">
                <PlaneTakeoff className="size-3.5" />
                booking
              </span>
              <span className="flex items-center gap-1">
                <Map className="size-3.5" />
                city guide
              </span>
            </div>
            <PromptInputSubmit
              isDisabled={!canSubmit(surface)}
              status={submitButtonStatus(surface)}
            />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  )
}
