import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
} from '@/components/ai-elements/tool'
import type {
  BookingToolInvocation,
  WeatherToolInvocation,
} from '@/tools'

export function WeatherToolPart({
  invocation,
}: {
  invocation: WeatherToolInvocation
}) {
  return (
    <Tool defaultOpen={invocation.state === 'output-available'}>
      <ToolHeader state={invocation.state} type="tool-weather" />
      <ToolContent>
        {invocation.input ? <ToolInput input={invocation.input} /> : null}
        <ToolOutput
          errorText={invocation.errorText}
          output={
            invocation.state === 'output-available' ? (
              <p className="text-sm">
                {invocation.output.location}: {invocation.output.temperature}°F,{' '}
                {invocation.output.condition}
              </p>
            ) : null
          }
        />
      </ToolContent>
    </Tool>
  )
}

export function BookingToolPart({
  invocation,
}: {
  invocation: BookingToolInvocation
}) {
  return (
    <Tool defaultOpen={invocation.state === 'output-available'}>
      <ToolHeader state={invocation.state} type="tool-booking" />
      <ToolContent>
        {invocation.input ? <ToolInput input={invocation.input} /> : null}
        <ToolOutput
          errorText={invocation.errorText}
          output={
            invocation.state === 'output-available' ? (
              <div className="space-y-1 text-sm">
                <p>
                  {invocation.output.origin} to {invocation.output.destination}:{' '}
                  {invocation.output.recommendedMode} for about £{invocation.output.estimatedCost}
                </p>
                <p className="text-muted-foreground">
                  {invocation.output.fitsBudget ? 'Within budget.' : 'Over budget.'}{' '}
                  {invocation.output.bookingAdvice}
                </p>
              </div>
            ) : null
          }
        />
      </ToolContent>
    </Tool>
  )
}
