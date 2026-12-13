/** A minimal structural view of a UI message — enough for text extraction. */
export type TextPart = { type: string; text?: string }
export type PartialUIMessage = { role?: string; parts: TextPart[] }

/** Concatenate the text parts of a UI message. Pure, unit-tier subject. */
export function getMessageText(message: PartialUIMessage): string {
  return message.parts
    .filter((p) => p.type === 'text')
    .map((p) => p.text ?? '')
    .join('')
}

/** True when a message contains a tool call/result part (`tool-*`). */
export function hasToolCall(message: PartialUIMessage): boolean {
  return message.parts.some((p) => p.type.startsWith('tool-'))
}
