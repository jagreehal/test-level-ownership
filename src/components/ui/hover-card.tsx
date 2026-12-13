'use client'

import * as React from 'react'
import { Tooltip, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

/**
 * Hover-card shim on React Aria Tooltip — aria-nova has no hover-card registry
 * item. Enough for ai-elements PromptInputHoverCard* re-exports.
 */
function HoverCard({
  children,
  openDelay = 700,
  ...props
}: {
  children?: React.ReactNode
  openDelay?: number
  closeDelay?: number
} & Record<string, unknown>) {
  return (
    <TooltipTrigger delay={openDelay} {...props}>
      {children}
    </TooltipTrigger>
  )
}

function HoverCardTrigger({ children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div data-slot="hover-card-trigger" {...props}>
      {children}
    </div>
  )
}

function HoverCardContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Tooltip>) {
  return (
    <Tooltip
      data-slot="hover-card-content"
      className={cn(
        'w-64 bg-popover p-4 text-popover-foreground shadow-md ring-1 ring-foreground/10',
        className,
      )}
      {...props}
    >
      {children}
    </Tooltip>
  )
}

export { HoverCard, HoverCardTrigger, HoverCardContent }
