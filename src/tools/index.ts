import type { InferUITools, UIMessage } from 'ai'
import { bookingTool } from './booking-tool'
import { weatherTool } from './weather-tool'

export const chatTools = {
  weather: weatherTool,
  booking: bookingTool,
} as const

/** Inferred input/output types for each tool in the chat tool set. */
export type ChatUITools = InferUITools<typeof chatTools>

/** UI messages from `/api/chat` with typed `tool-*` parts. */
export type ChatUIMessage = UIMessage<unknown, never, ChatUITools>

export type { WeatherToolInvocation, WeatherUITool } from './weather-tool'
export type { BookingToolInvocation, BookingUITool } from './booking-tool'
export { bookingTool, weatherTool }
