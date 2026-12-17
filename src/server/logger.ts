/**
 * Tiny structured logger — no observability stack, just JSON lines.
 *
 * Swap this for pino or OpenTelemetry in a real app. No test depends on the
 * logging implementation.
 */
type Fields = Record<string, unknown>

function emit(level: string, fields: Fields, msg?: string) {
  // Stay quiet under test so log noise doesn't pollute reporter output.
  if (globalThis.process?.env?.NODE_ENV === 'test') return
  console.log(JSON.stringify({ level, time: new Date().toISOString(), msg, ...fields }))
}

export type Logger = {
  info: (a?: Fields | string, b?: string) => void
  error: (a?: Fields | string, b?: string) => void
  child: (bindings: Fields) => Logger
}

function makeLogger(bindings: Fields): Logger {
  const at = (level: string) => (a?: Fields | string, b?: string) => {
    if (typeof a === 'string') emit(level, bindings, a)
    else emit(level, { ...bindings, ...a }, b)
  }
  return { info: at('info'), error: at('error'), child: (extra) => makeLogger({ ...bindings, ...extra }) }
}

export const log = makeLogger({ service: 'test-level-ownership' })

export function createRequestLogger(request: Request, extra: Fields = {}): Logger {
  const url = new URL(request.url)
  return log.child({ method: request.method, path: url.pathname, ...extra })
}

export type RequestLogger = Logger
