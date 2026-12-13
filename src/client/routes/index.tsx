import { createFileRoute } from '@tanstack/react-router'
import Chat from '../Chat'

/** The chat surface — streaming, tool cards, error states. */
export const Route = createFileRoute('/')({
  component: Chat,
})
