import { spawn, type ChildProcessByStdio } from 'node:child_process'
import type { Readable } from 'node:stream'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { chromium } from 'playwright'
import { toSse, type UIChunk, UI_STREAM_HEADERS, weatherReply } from '../src/msw/ui-stream'

const OUT = path.resolve('e2e/fixtures')
const APP_URL = 'http://127.0.0.1:5173'
const READY_TIMEOUT_MS = 30_000

mkdirSync(OUT, { recursive: true })

async function waitForServer(url: string, timeoutMs: number) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {
      // Keep polling until the dev server is ready.
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }

  throw new Error(`Timed out waiting for dev server at ${url}`)
}

function startDevServer(): ChildProcessByStdio<null, Readable, Readable> {
  const child = spawn('pnpm', ['exec', 'vite', '--host', '127.0.0.1'], {
    cwd: process.cwd(),
    stdio: ['ignore', 'pipe', 'pipe'],
    env: process.env,
  })

  child.stdout.on('data', (chunk) => process.stdout.write(chunk))
  child.stderr.on('data', (chunk) => process.stderr.write(chunk))

  return child
}

async function stopDevServer(child: ChildProcessByStdio<null, Readable, Readable>) {
  if (child.killed) return
  child.kill('SIGINT')
  await new Promise<void>((resolve) => child.once('exit', () => resolve()))
}

async function fillPrompt(page: import('playwright').Page, text: string) {
  await page.getByPlaceholder('Ask about a trip, route, budget, or destination…').fill(text)
  await page.locator('button[type="submit"]').click()
}

async function recordHarFixture(options: {
  file: string
  prompt: string
  fulfill: { status: number; contentType?: string; headers?: Record<string, string>; body: string }
  waitForText?: RegExp | string
  waitForError?: boolean
}) {
  const browser = await chromium.launch()
  const context = await browser.newContext({
    recordHar: {
      path: path.join(OUT, options.file),
      mode: 'full',
      urlFilter: '**/api/chat',
    },
  })
  const page = await context.newPage()

  await page.route('**/api/chat', (route) =>
    route.fulfill({
      status: options.fulfill.status,
      contentType: options.fulfill.contentType,
      headers: options.fulfill.headers,
      body: options.fulfill.body,
    }),
  )

  await page.goto(APP_URL)
  await fillPrompt(page, options.prompt)

  if (options.waitForError) {
    await page.getByTestId('chat-error').waitFor()
  } else if (options.waitForText) {
    await page.getByText(options.waitForText).waitFor()
  }

  await context.close()
  await browser.close()
}

async function main() {
  const devServer = startDevServer()

  try {
    await waitForServer(APP_URL, READY_TIMEOUT_MS)

    const happyBody = toSse(
      weatherReply({
        location: 'Lisbon',
        temperature: 72,
        condition: 'Sunny',
        text: 'It is 72°F and sunny in Lisbon.',
      }) as UIChunk[],
    )

    await recordHarFixture({
      file: 'chat.har',
      prompt: 'What will the weather be like in Lisbon this weekend, and what should I pack?',
      fulfill: {
        status: 200,
        headers: UI_STREAM_HEADERS,
        body: happyBody,
      },
      waitForText: /72°F and sunny/i,
    })

    await recordHarFixture({
      file: 'chat-bug.har',
      prompt: 'What will the weather be like in Lisbon this weekend, and what should I pack?',
      fulfill: {
        status: 500,
        contentType: 'text/plain',
        body: 'upstream model error',
      },
      waitForError: true,
    })

    console.log('Recorded e2e/fixtures/chat.har and e2e/fixtures/chat-bug.har')
  } finally {
    await stopDevServer(devServer)
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
