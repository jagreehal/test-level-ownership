# Test Level Ownership

**Each additional test must catch a distinct, plausible failure.** That is the rule.
Everything else here is a way to apply it.

The four levels (unit, integration, component, browser) are the default way to apply it
in this repo: give each claim one owner, and add coverage at another level only when it
catches a failure the existing test cannot. They are a starting point, not a law; the
exception rule is part of the policy, not a loophole in it.

Without that distinction, you can end up checking the same loading spinner in a
component test and a Playwright journey, or maintaining three copies of a chat mock.
A field rename then breaks several suites without buying confidence at another seam.

The travel-concierge app provides three examples:

- **Chat:** request routing, model and weather adapters, booking estimates, and a
  streaming UI. Composer rules live in `src/lib/chat-surface.ts`.
- **Bookings:** tenant scope, search, table controls, and a detail route. Tests
  separate list rules from component interactions and route wiring.
- **Travellers:** a second index using the same list reducer. Unit tests cover shared
  transitions; `TravellersTable.test.tsx` checks its copied controls. Playwright
  covers scope and navigation without another table-mechanics suite.

## Install the agent skill

[![skills.sh](https://skills.sh/b/jagreehal/test-level-ownership)](https://skills.sh/jagreehal/test-level-ownership)

[`choose-test-level`](skills/choose-test-level/SKILL.md) gives your coding agent
these placement rules. It reads your repository's test tools and paths first, then
assigns each claim to one of your levels and names the failure that claim's test
catches.

```bash
npx skills add jagreehal/test-level-ownership --skill choose-test-level
```

## Who writes these tests

Coding agents mean anyone who knows how the software should behave can now write a test.
A product owner can describe the behaviour, have an agent write a native Playwright or
Vitest test, and check the result, without learning Playwright or Gherkin. See
[My product owner wrote more Playwright tests than I did](https://arrangeactassert.com/posts/my-product-owner-wrote-more-playwright-tests-than-i-did/).

Contributors need the same placement rules. Describe the scenario, then use
[`choose-test-level`](skills/choose-test-level/SKILL.md) to assign each claim.
An agent can write the native test; you review the behaviour and the
[living report](#living-documentation), including values from the run. You can
collaborate through that conversation and report without a separate executable language.

The same placement rules let a product owner change behaviour, not only describe it.
Keep business rules explicit in domain language, with focused tests of their
observable behaviour. That lets the author check each rule instead of trusting a demo.
The change then goes through the same review and CI as anyone's. Engineers still own
the work that needs engineering judgement, such as auth, API contracts and data
migrations; the tenant-scope note in
[Failure mode 2](#failure-mode-2-tenant-scope-has-no-home-in-the-levels-table) is an
example. See
[Product people belong in the codebase](https://arrangeactassert.com/posts/product-people-belong-in-the-codebase/).

## The four levels

Use these responsibilities as defaults. For an exception, name the additional
failure you expect to catch.

| Level               | Tooling                          | Owns                                 | Main seam                 | Lives in                            |
| ------------------- | -------------------------------- | ------------------------------------ | ------------------------- | ----------------------------------- |
| 1. Unit             | Vitest                           | Pure logic                           | none                      | `tests/unit/*.story.test.ts`        |
| 2. Integration      | Vitest + MSW + mocked model      | Orchestration and upstream contracts | mocked adapters           | `tests/integration/*.story.test.ts` |
| 3. Component        | Vitest browser mode + Storybook + MSW | The variation matrix of one surface  | mocked `/api/chat`        | `src/**/*.test.tsx` + `src/**/*.stories.tsx` |
| 4. Executable story | Playwright                       | One user journey across surfaces     | nothing, or the model boundary | `e2e/**/*.story.spec.ts`            |

Level 4 splits by what it replaces, and the directories say which:
`e2e/full/` replaces nothing, `e2e/mocked-model/` replaces `/api/chat`,
`e2e/record-replay/` replaces the server with a recording of it. See
[End-to-end scope](#end-to-end-scope) for the limits of each claim.

Use these rules when adding coverage:

1. Keep the component state matrix in the component tier. In a browser journey, you
   may assert the same text to check that the response reached the page. Name that
   wiring claim in the test.
2. Check cross-route navigation through the app in a browser journey.
3. Count a state as covered when you have an executable assertion for it. The story
   shows the state; the matching `.test.tsx` owns the claim. A story is never the claim.
4. Extract business rules that you can reproduce through a browser into functions or
   reducers. Keep browser-dependent checks, including focus, scroll, CSS interaction,
   pointer capture, history, native forms, and the accessibility tree, in a browser.
5. Cover a capability at several levels when each test makes a distinct claim at a
   different seam. Choose the cheaper runner for duplicate claims.

The [bookings example](#a-second-worked-example-the-bookings-index) applies these
rules to table controls, tenant scope, and a debounce bug.

## Pick the shallowest level that proves the behaviour

Split a capability into claims, then choose the shallowest level that can prove each one.

```mermaid
flowchart TD
    B[A behaviour to prove] --> Q1{Pure logic,<br/>no UI, no network?}
    Q1 -->|yes| U[Unit · Vitest<br/>tests/unit]
    Q1 -->|no| Q2{Orchestration across modules,<br/>or an upstream contract?}
    Q2 -->|yes| I[Integration · Vitest + MSW<br/>tests/integration]
    Q2 -->|no| Q3{States of one surface,<br/>no navigation?}
    Q3 -->|yes| C[Component · Vitest browser + Storybook<br/>src/**/*.test.tsx]
    Q3 -->|no| Q4{One user journey<br/>in a real browser?}
    Q4 -->|yes| E[Executable story · Playwright<br/>e2e]
    Q4 -->|no / unsure| X[Split the behaviour<br/>or extract logic down]
```

"Shallowest" means the cheapest *reliable* evidence over the life of the code, not the
fastest runner today. Do not extract a helper only so a test can move down: an
interface that exists for the test is a cost, and a slightly broader test that survives
refactoring can be cheaper to keep.

**If the same claim fits two levels, choose the shallower one.** The usual trap is
Component vs Executable story: table sort, pagination, page size, and selection belong
in the component tier. Playwright owns journey wiring such as viewer scope, empty gates,
fail-closed deep links, and cross-route navigation.

Agents and contributors can apply the same triage with the
[`choose-test-level`](skills/choose-test-level/SKILL.md) skill.

## Ownership ledger

Use this table when two levels appear to cover the same feature. Read the **claim**
column: tenant scope is one capability, but its rule, server enforcement, and browser
wiring are three different behaviours. Sorting also splits into a pure ordering rule and
the table interaction that invokes it.

| Capability                     | Claim being proved                                                                   | Owner            | Executable example                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------------ | ---------------- | -------------------------------------------------------------------------------------- |
| Table sorting                  | `sortBookings()` produces the expected row order                                     | Unit             | `bookings-list.story.test.ts` → `Booking sort`                                         |
| Table sorting                  | A sort click toggles direction and exposes the correct `aria-sort` state             | Component        | `BookingsTable.test.tsx` → `"sorting toggles both directions and reports it to assistive tech"`                              |
| Search                         | Filtering returns the correct rows for a query                                       | Unit             | `bookings-list.story.test.ts` → `Booking search`                                       |
| Search                         | The input updates `?q=` and a reload restores it                                     | Executable story | `bookings.story.spec.ts` → `search filters the list and survives a reload via the URL` |
| Tenant scope                   | `visibleTo()` returns only rows allowed by the viewer rule                           | Unit             | `bookings-list.story.test.ts` → `Booking visibility`                                   |
| Tenant scope                   | The real Hono handler enforces that rule before returning data                       | Integration      | `bookings-api.msw.story.test.ts` → `Bookings endpoint scope`                           |
| Tenant scope                   | Viewer identity reaches the server and the scoped response reaches the rendered page | Executable story | `bookings.story.spec.ts` → `an agent sees only their own agency`                       |
| Table pagination and selection | The shared table mechanics produce the expected states                               | Component        | `BookingsTable.test.tsx` → pagination and selection tests                         |
| Travellers index               | Scope, empty-page branching, and navigation work for the second routed entity        | Executable story | `travellers.story.spec.ts`                                                             |

If two proposed tests would occupy the same row, keep the shallower one. If they need
separate rows, name the distinct claim before adding the second test.

## Chat boundaries

The chat app gives you several boundaries to test: a model classifies requests,
specialists call tools, the weather adapter fetches external data, and the UI renders
partial responses. The booking estimator provides a deterministic comparison.

```mermaid
flowchart LR
    Req[Traveller request] --> Router[Router seam<br/>routeTripRequest]
    Router --> Agent[Model seam<br/>createChatAgent]
    Agent --> Weather[Weather seam<br/>getWeather → upstream provider]
    Agent --> Booking[Booking seam<br/>quoteTrip · pure logic]
    Agent --> Stream[UI stream seam<br/>ui-stream.ts]
    Stream --> UI[Chat surface]
```

The booking estimator is deterministic, so a unit test owns it. The weather provider is
external, so an integration test owns the contract with it. The chat surface renders
empty, streaming, tool-result, and error states, so Storybook owns that matrix. A
traveller asking about the weather and getting a streamed answer is a journey, so
Playwright owns it. Use the diagram to locate the seam your claim crosses.

## The levels, with real code

### Level 1: Unit owns pure logic

Test pure functions without a network or DOM. This example checks message parsing.

```ts
// tests/unit/messages.story.test.ts
it('joins the text parts of a message', async ({ task }) => {
  story.init(task)
  story.given('a message with two text parts and a tool part')
  const message = {
    role: 'assistant',
    parts: [
      { type: 'text', text: 'It is ' },
      { type: 'tool-weather' },
      { type: 'text', text: '72°F.' },
    ],
  }
  story.when('the text is extracted')
  story.then('only the text parts are concatenated')
  expect(getMessageText(message)).toBe('It is 72°F.')
})
```

This level does not prove orchestration, network behaviour, or rendering. If your test
needs any of those, it is not a unit test.

### Level 2: Integration owns orchestration and the upstream contract

Run the real `getWeather` fetch-and-parse path against an MSW provider response.
A handler describes the provider from the provider's side: when this request arrives,
answer with that. Each test adds the behaviour it needs with `server.use()`, and
`server.resetHandlers()` removes it afterwards. `onUnhandledFrame: 'error'` fails a
test that makes a request no handler describes.
Check the mapping, fixture/schema agreement, and upstream failure handling. The local
schema check cannot detect a provider change until you update the schema or check a
live response.

```ts
// tests/integration/weather-tool.msw.story.test.ts
it('maps a mocked provider response to weather', async ({ task }) => {
  server.use(
    http.get('https://wttr.in/:location', () => HttpResponse.json(WEATHER_PROVIDER_OK)),
  )
  const weather = await getWeather('San Francisco')
  expect(weather).toEqual({
    location: 'San Francisco',
    temperature: 72,
    condition: 'Sunny',
  })
})

it('the fixture matches the boundary schema', () => {
  // fixture vs local schema only: an upstream change is invisible here.
  expect(() => WeatherApiResponse.parse(WEATHER_PROVIDER_OK)).not.toThrow()
})

it('surfaces an upstream failure as an error', async () => {
  server.use(
    http.get(
      'https://wttr.in/:location',
      () => new HttpResponse('down', { status: 503 }),
    ),
  )
  await expect(getWeather('Nowhere')).rejects.toThrow(/503/)
})
```

This level does not own visual states, navigation, or pixels.

### Level 3: Component owns the variation matrix of one surface

Use stories to catalogue states that someone would inspect. `WeatherToolPart` has
running, result, and error states, supplied through props.

Keep each state's data in a test-data module. The story shows it, and a Vitest
browser-mode test renders the component with the same data and asserts on it. Neither
file imports the other:

```ts
// src/client/components/WeatherToolPart.test-data.ts
export const result: WeatherToolInvocation = {
  toolCallId: 'c1',
  state: 'output-available',
  input: { location: 'San Francisco' },
  output: { location: 'San Francisco', temperature: 72, condition: 'Sunny' },
}
```

```tsx
// src/client/components/WeatherToolPart.stories.tsx
export const Result: Story = { args: { invocation: result } }

// src/client/components/WeatherToolPart.test.tsx
test('a completed call shows the temperature and the condition', async () => {
  await render(<WeatherToolPart invocation={result} />)

  await expect.element(page.getByText(/72°F/)).toBeInTheDocument()
  await expect.element(page.getByText(/Sunny/)).toBeInTheDocument()
})
```

A designer opens the same state at `localhost:6006` that the test proves. Both runners
use Chromium through Playwright and load the production stylesheet.

`Chat` takes no props: it owns its data wiring, so its stories and tests each install
an MSW handler for `/api/chat` and ask a question from `Chat.test-data.ts`, the same
way: fill the input, press Enter. The stories' `play` asks and stops, for a person to
watch the reply stream in. `Chat.test.tsx` renders `Chat`, adds the same handler with
`worker.use(chatHandler(...))`, asks, and asserts. Clicking a suggestion looks the same
as asking, so that behaviour has a test and no story. The eight
`BookingsTable` mechanics checks have no story: they use the same rows and differ only
in the controls you click.

This level stays on one surface. It does not route between surfaces, prove end-to-end
contracts, or replay a whole journey.

Render the real children. A `vi.mock` on a child component tests a tree that never runs
in production, and ties the test to which file imports which. The tool parts take their
data as props, so their tests need no mocks and no MSW; only `Chat`, which owns its data
wiring, uses MSW. Write one claim per test, so a red test names what broke.

Vitest's component-testing guide calls rendering several components together an
"integration strategy". Here that is still Level 3, because it stays on one surface.
Level 2 integration means server orchestration and upstream contracts, in Node.

#### Where the claim lives

A story shows a state. A test makes a claim about it. Each file's name says which
it is, and holds only that:

| File | Holds | Never holds |
| --- | --- | --- |
| `Thing.tsx` | the component | |
| `Thing.stories.tsx` | states: args, and a `play` only to click through to a state | `expect` |
| `Thing.test.tsx` | the claims, and every step a test takes to reach its state | an import of the stories |
| `Thing.test-data.ts` | the data the stories and the tests both use (`test-data.ts` when the folder is the component's own) | assertions, test helpers |

Test data is not a test, but only stories and tests use it, and the name says so. A
lint rule (`no-restricted-imports` on `**/*.test-data`, in `oxlint.config.ts`) stops app
code importing it, and Vitest's `*.test.tsx` glob does not match it, so it never runs as a
test. A fixture that proves a mechanic nobody browses stays in its test file.

Three rules keep the split honest:

- **`play` reaches a state; it never asserts.** Opening a dialog so a designer can
  review it is a story. Checking that cancelling keeps the record and returns focus is
  a test. No `expect` in a stories file.
- **A test never imports its stories.** It renders the component and takes every step
  itself, so it reads top to bottom in one file and does not depend on Storybook's
  setup. When a story and a test need the same setup, share it as a module both
  import, as `chatHandler` is shared, not through the story.
- **The number of stories does not grow with the number of tests.** If the sidebar
  starts listing behaviours ("Search ignores whitespace", "Delete prevents duplicate
  submissions"), those are tests posing as stories.

Stories still earn their keep without assertions: `pnpm test:storybook` renders every
one and fails on a thrown error. When the difficulty is an input/output matrix rather
than rendering or browser events, go a tier lower: twenty permutations belong in node at
millisecond cost, with one or two browser examples proving the result reaches the screen.

Here: the tool parts share test data, `Chat` shares its MSW handlers and questions, the
`BookingsTable` states render the harness directly and its mechanics have no story, and
`listIndexReducer` stays in the node tier.

Tests can say what a story cannot: *for any input*. `WeatherToolPart.test.tsx` adds two
fast-check properties over generated calls: any completed call shows its location,
temperature and condition, and any failed call keeps its error text hidden until you
open it. With the error details open by default, the second property fails and the named
error test still passes, because the named test never checks the text is hidden before
the click. Twenty-five runs in Chromium take about a second.

#### Component-tier sharp edges

Version-sensitive, each one cost an afternoon:

- **A test never imports a stories file.** Besides keeping each test in one file,
  `meta.args` calling `fn()` at module scope looks for a Vitest suite that has not
  started, and a top-level stories import fails collection with `Vitest failed to find
  the current suite`.
- **Give the browser project its own config file with a `name`.** Nesting
  `browser: { enabled: true }` inside an inline `projects` array leaves the tests in
  the forks pool: `vitest/browser can be imported only inside the Browser Mode`.
- **Keep the MSW worker in its own module.** The setup file and a test import the
  worker from `src/msw/browser.ts`. A test that imports the setup file instead runs it
  a second time, and the second worker fails with `Failed to replace a global value at
  "WebSocket": already replaced`.
- **`toHaveTextContent` matches the whole text.** In Vitest 5 a string must equal the
  element's text, and a regular expression is not a partial match either. Use
  `toMatchTextContent` for part of it, or find the text inside the element.
- **Roles follow Playwright's engine, not Testing Library's.** A `<th>` without
  `scope="col"` is not a `columnheader` to `page.getByRole`, though Testing Library
  finds it. Fix the markup: screen readers read it the same way.
- **Paste large input; don't type it.** `userEvent.fill` with thousands of lines runs
  for over fifteen seconds. Put the text on the clipboard (grant `clipboard-read` and
  `clipboard-write` in the provider's `contextOptions`) and paste it, as a person would.
- **Pre-bundle what tests import late.** The first run after adding `fast-check` to a
  browser test reloaded the page mid-run (`Vite unexpectedly reloaded a test`).
  `optimizeDeps.include` in `vitest.component.config.ts` lists it so a cold CI cache
  does not hit that.
- **Hold a pending state with a promise you resolve.** Pass a fake that returns
  `new Promise((resolve) => { answer = resolve })`, assert the disabled button or the
  spinner, call `answer(rows)`, then assert what follows. A story that only shows the
  pending state uses a promise that never resolves.
- **Check a download by its Blob.** Spy on `URL.createObjectURL` to keep the Blob and
  on `HTMLAnchorElement.prototype.click` to stop the save, then read `await blob.text()`.
  Set `restoreMocks: true` in the component config so the spies do not reach the next test.
- **Count elements with `expect.poll`.** `expect.element` takes one locator. For a row
  count, poll it: `await expect.poll(() => page.getByRole('row').elements().length).toBe(26)`.
- **Default the props in one `render` helper.** It fills in the usual props, wraps the
  injected server call in `vi.fn`, and returns the spy. Locators can sit at module scope:
  they are lazy and resolve when used.
- **Under Next.js, give the browser a `process.env`.** Code that reads it at module scope
  throws in the browser project; `define: { 'process.env': {} }` in the component config
  matches what Next provides. Exclude `src/**/*.test.tsx` from the Node config so the two
  runners do not collect each other's files.
- **Remount on story change.** MSW handlers reset per story; React state does not.
  `.storybook/preview.tsx` keys the decorator with `storyId` for that reason.
- **Two runners.** `pnpm test:storybook` renders every story as a smoke check,
  `pnpm test:component` runs every claim. Each pays its own browser startup.

### Level 4: Executable story owns one user journey

Drive the app in a browser with an authored `/api/chat` stream for a deterministic
weather journey. Check the answer, expand the tool card, and run an accessibility check
on the resulting page.

```ts
// e2e/mocked-model/chat.story.spec.ts
test('user asks for the weather and gets a streamed answer with a tool card', async ({
  page,
}, testInfo) => {
  story.init(testInfo, { ticket: 'ENG-101', tags: ['e2e', 'mock', 'weather'] })

  await mockChat(
    page,
    weatherReply({
      location: 'Lisbon',
      temperature: 72,
      condition: 'Sunny',
      text: 'It is 72°F and sunny in Lisbon.',
    }),
  )
  await page.goto('/')

  await ask(
    page,
    'What will the weather be like in Lisbon this weekend, and what should I pack?',
  )

  await expect(page.getByText(/72°F and sunny/i)).toBeVisible()
  const toolCard = page.getByRole('button', { name: /weather.*Completed/i })
  await expect(toolCard).toBeVisible()
  await toolCard.click()
  await expect(page.getByText(/Lisbon: 72°F/i)).toBeVisible()

  await expectNoSeriousA11yViolations(page, testInfo, 'weather-journey')
})
```

This level does not re-check every surface state, re-test helper logic, or replace
integration coverage with slower browser runs.

## A second worked example: the bookings index

Use `/bookings` to separate the claims in an index page: list rules, table
interactions, tenant scope, and navigation.

### Failure mode 1: the component tier exists but proves nothing

You can write `Empty`, `Loading`, and `SelectAll` stories and still have no behavioural
coverage. Configure a runner, put assertions in the appropriate files, and run both
component-tier projects in CI:

```bash
pnpm test:component    # claims in src/**/*.test.tsx, real Chromium
pnpm test:storybook    # every story renders (smoke check)
```

The Storybook runner mounts the catalogue entries, so a render that throws fails the
build. The component runner checks the claims in `.test.tsx` files. For a story without
assertions, find the matching test before treating the state as covered.

`BookingsTable.test.tsx` checks sort direction and `aria-sort`, the four pagination
controls and their disabled edges, page-size changes, and selection. Keep those
interaction fixtures in the test file; use the catalogue for loading and empty states.

### Failure mode 2: tenant scope has no home in the levels table

Check tenant scope at three seams: the pure visibility rule, the server handler, and
the routed page. A failure can expose another agency's data.

Use the viewer search param to enter the browser journey under a chosen identity:

```ts
// e2e/full/bookings.story.spec.ts
await bookings.goto('agent-south')
await expect(bookings.totalCount).toHaveText('25 bookings') // north holds 39
// Check row identity as well as the count.
await expect(bookings.rows.first().getByRole('link')).not.toHaveText(
  northFirstReference,
)
```

The seed has 39 north bookings and 25 south bookings. Unit tests guard that distribution.
Assert row identity as well as counts when checking scope, so a test cannot pass with
the wrong agency's rows.

At the unit tier, check `visibleTo()` in `tests/unit/bookings-list.story.test.ts`.
At integration, call the Hono handler through `api.request()` in
`tests/integration/bookings-api.msw.story.test.ts`. Use the browser journey to check
viewer propagation, rendered rows, and rejection of a deep link to another agency's booking.

What this proves is filtering under a *supplied* identity. The server trusts the
`x-viewer-id` header so the demo can switch roles, which means none of these tests
says anything about authentication or impersonation. If you copy the template, derive
the viewer from a verified session on the server, and test that separately.

### Failure mode 3: the bug that hides one level too high

A user types in the search box, ticks a row, and clicks delete. The dialog reads
**"Delete 0 bookings"** because the debounce callback clears selection after the click.

Retrying the browser sequence can hide the failure. Fix the reducer so settling a query
you have applied preserves the state:

```ts
// src/lib/list-index.ts
case 'searchSettled':
  // A settle carrying a value we have already applied is a no-op.
  if (action.value === state.appliedQuery) return state
  return { ...state, appliedQuery: action.value, page: 1, ...CLEARED }
```

Check the selected id and state identity in a unit test:

```ts
// tests/unit/list-index-state.story.test.ts
const settled = listIndexReducer(state, { type: 'searchSettled', value: 'lisbon' })
expect(settled.selectedIds).toEqual(['bkg-001']) // the selection survives
expect(settled).toBe(state) // and React does not re-render
```

Extract state transitions when retries hide ordering bugs in your UI. Use bounded
polling for asynchronous work, such as a web-first assertion or `expect.poll` on a
background job.

### Redundant browser coverage, kept and runnable

`e2e/anti-patterns/bookings-table-mechanics.story.spec.ts` is the bookings spec with
browser tests for sort toggling, page size, pagination and select-all. In this app they
are redundant: the component tier already owns those claims and nothing in the browser
adds a failure the harness misses. Skipped by default.

That is a judgement about this app, not about browser table tests. Where a pagination
click hits a loader, URL persistence, or a server-side query, the browser test catches a
failure the component harness cannot, and the exception rule says keep it.

Run the passing browser examples and compare them with the component tests:

```bash
pnpm test:e2e:antipattern   # 5 tests, real browser
pnpm test:component         # component mechanics and edge cases
```

Copying these browser checks to travellers, invoices, and agencies adds maintenance
for controls you can cover at the component tier. Each anti-pattern test has an
`owner:` annotation pointing to its existing coverage. Compare the assertions too:
"something changed" gives you less evidence than "TM-1063 is now first".

In this repo, page objects hold locators and navigation. That is a local constraint,
not a universal rule: a small domain action such as `submitApplication()` can make a
journey read better. What to avoid is helpers that hide assertions or make generic
mechanics free to repeat; the banned-helper list in `e2e/pages/bookings-index.page.ts`
names them.

### Travellers without another browser table suite

In `e2e/full/travellers.story.spec.ts`, check agency scope (3 north / 2 south), the
empty-tenant gate, and preservation of `?viewer=` when navigating between the indexes.
Check its copied control wiring in `TravellersTable.test.tsx`. Reuse the reducer's
unit coverage and the bookings component suite for the transition matrix.

## A third worked example: a manual test case, decomposed

A ticket can contain a manual script spanning several test owners. Before automating
it, separate the claims.

[Decomposing a manual test case](docs/decomposing-a-manual-test-case.md) covers an
async export with a toast, notification, email, and spreadsheet. It distributes nine
behaviours across two unit tests, two integration tests, three stories, and one browser
journey. It also identifies checks outside the suite, including email deliverability,
Excel, and environment parity.

## The three Playwright modes

Choose a Playwright mode according to the boundary you need to replace.

```mermaid
flowchart TD
    PW[Playwright journey] --> M{What does the claim need?}
    M -->|"the whole stack, for real"| Full[Full · e2e/full<br/>nothing replaced]
    M -->|"a known, deterministic model reply"| Mock[Model mocked · e2e/mocked-model<br/>page.route authors /api/chat]
    M -->|"a real captured conversation<br/>or a production incident"| HAR[Record &amp; replay · e2e/record-replay<br/>HAR replay]
    Mock --> Reuse[Shared stream format: src/msw/ui-stream.ts]
    HAR --> Reuse
```

In **`e2e/full/`**, exercise the browser, router, HTTP, Hono handler, and store
without replacements. Use these journeys for tenant scope through the full app.

In **`e2e/mocked-model/`**, author the `/api/chat` response with `page.route` and
reuse `src/msw/ui-stream.ts`. You can assert exact wording such as `72°F and sunny`
without a live model. Your claim stops at `/api/chat`.

In **`e2e/record-replay/`**, replay a captured HAR to reproduce an incident or guard a
regression. You exercise the app against a recorded response, bypassing the server.
Refresh recordings when the contract changes.

```bash
pnpm test:e2e                 # all three, offline
RECORD=1 pnpm test:e2e:record # capture fresh HARs, needs a live model
pnpm record:fixtures
```

### End-to-end scope

Use this table to identify which parts you exercise with real code.

| | Browser | Router | App code | HTTP | Server handler | Store | Model |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Unit | n/a | n/a | n/a | n/a | n/a | n/a | n/a |
| Integration | n/a | n/a | n/a | real | real | real | **mocked** |
| Component | real | n/a | real | real | **MSW** | **MSW** | **MSW** |
| `e2e/full/` | real | real | real | real | real | real | n/a |
| `e2e/mocked-model/` | real | real | real | **page.route** | n/a | n/a | n/a |
| `e2e/record-replay/` | real | real | real | **HAR** | n/a | n/a | n/a |

Read a row from left to right and stop at the first replacement. Your end-to-end
claim stops at that seam; use separate tests for the code beyond it.

With deterministic seed data behind a real handler, you exercise server enforcement.
With `page.route`, you check the browser against the response you supplied.

This repo has no live-model assertions. `RECORD=1` captures responses for later replay;
you still need separate checks to detect changes in the model's behaviour or stream
format. For this teaching repo, use deterministic fixtures. Before deploying an AI
product, add model evaluations and a live smoke check sized to the risk, with assertions
that tolerate variation in the wording.

## Properties and exploration

The levels say where a claim lives. Whether it is proved by an example or by a
property is a separate choice.

- **Properties at the unit level.** `tests/unit/list-properties.story.test.ts`
  uses fast-check to state rules for any input: `visibleTo` never returns a row
  outside the viewer's scope, sorting is a stable permutation, and the list
  reducer keeps its invariants under any sequence of actions. Planting the
  debounce-settle race, a scope leak, or a page-size change that drops the
  selection each fails a property. A failure prints a seed; it is a bug, never
  a flake to retry.
- **Exploration in the browser.** `e2e/explore/scope.bombadil.ts` lets
  [Bombadil](https://github.com/antithesishq/bombadil) random-walk the
  production build (it does not render against the Vite dev server) and checks,
  in every state, that rendered rows belong to the viewer shown on the page. It
  owns no claim. When it finds something, fix the bug and pin it at the cheapest
  level that reproduces it. Its first violation here was a wrong oracle: during
  a pending code-split navigation the old page stays interactive while the URL
  moves on, so "rows match the URL viewer" is false for a moment without
  anything leaking.

```bash
pnpm build && PORT=5197 pnpm start   # in one terminal
pnpm explore                          # 2 minutes, stops at the first violation
```

## Ownership at a glance

Use this summary to review a proposed test's scope.

| Level            | Owns                                                                                                                                                                                                                                         | Does not own                                                                                                                    |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Unit             | parsing, arithmetic, usage and cost math, small state-free helpers, **list rules (scope, filter, sort, paginate)**, **UI state machines (`list-index`, `chat-surface`) and their interaction invariants**                                    | model orchestration, network, rendering                                                                                         |
| Integration      | agent tool loops, upstream error mapping, contract validation, collaboration behind one seam, **server-side authorization applied through the real handler**                                                                                 | visual states, navigation, pixel assertions                                                                                     |
| Component        | empty, loading, streaming, tool-card, and error states, interaction inside one surface, **generic table mechanics: sort toggling, pagination, page size, selection (once, for every index)**, the documented variation matrix               | routing between surfaces, end-to-end contracts, every product journey                                                           |
| Executable story | one user-visible journey, ticket-level behaviour, browser wiring, a11y on the path that matters, streamed answers and graceful degradation, **viewer/tenant scope through every real layer** (`e2e/full/`), **page-level empty-state gates**, **fail-closed deep links** | re-checking surface states, re-testing helpers, replacing integration coverage, **per-entity copies of shared table mechanics**, **any claim about the live model** |

## Mocking rules

- Mock at the seam outside your claim, and name that seam in the directory path.
- Limit the end-to-end claim to the code before the replacement.
- Reuse fixtures from `src/msw/ui-stream.ts` and HTTP handlers from `src/msw/handlers.ts`
  before adding payloads.
- Use Playwright route mocks for authored responses and HAR replay for captured regressions.

With MSW (the names are from its docs):

- **Write handlers from the server's side.** A handler is network behaviour: when
  request X arrives, answer Y. The code under test makes a real request and does not
  know it was intercepted.
- **Initial handlers are the happy path; a test adds overrides.** `src/msw/handlers.ts`
  holds the successful answers. A test prepends an error or a variant with
  `server.use()` or `worker.use()`, a story lists its own in `parameters.msw`, and
  `resetHandlers()` removes them so the next test starts from the happy path.
- **Do not assert on the intercepted request.** Assert how the code reacts to the
  answer. To check a header or a body, make the handler reject a bad request as the
  server would: the bookings handler answers 401 without `x-viewer-id`, and the test
  expects rows.
- **Fail on requests nobody described.** Node tests listen with
  `onUnhandledFrame: 'error'`. Storybook and the component tests use `'bypass'`,
  because the browser also loads the page's own modules and assets.
- **Keep handlers from drifting.** Each fixture is parsed by the boundary schema in an
  anti-drift test, and the chat fixtures share one stream format.

Shared fixtures keep every tier on one stream format. Chat specs assert against an
authored stream or a recording, which keeps this suite deterministic. A product built
from this template adds independent checks at each real boundary, model evaluations,
and a live smoke test with loose assertions, sized to the risk.

## File placement

| Path                      | What lives there                            | Level            |
| ------------------------- | ------------------------------------------- | ---------------- |
| `src/lib/`                | Pure logic                                  | Unit             |
| `src/lib/bookings.ts`     | Scope / filter / sort / paginate            | Unit             |
| `src/lib/travellers.ts`   | Same for the second entity                  | Unit             |
| `src/lib/list-index.ts`   | Index-page state machine                    | Unit             |
| `src/lib/chat-surface.ts` | Composer / busy / submit-button phase       | Unit             |
| `src/tools/`              | Tool modules + adapters                     | Integration      |
| `src/server/`             | API + agent orchestration                   | Integration      |
| `src/client/routes/`      | TanStack file routes                        | Executable story |
| `src/client/components/`  | Product surfaces + stories                  | Component        |
| `tests/unit/`             | Level 1 specs                               | Unit             |
| `tests/integration/`      | Level 2 specs                               | Integration      |
| `e2e/full/`               | Level 4, nothing replaced                   | Executable story |
| `e2e/mocked-model/`       | Level 4, `/api/chat` authored               | Executable story |
| `e2e/record-replay/`      | Level 4, HAR replay                         | Executable story |
| `e2e/anti-patterns/`      | Duplicate mechanics coverage, opt-in      | n/a                |
| `e2e/pages/`              | Page objects: locators and navigation here | n/a                |

Page objects here hold locators and navigation. A domain action is fine; a shared
`validateRowsPerPage()` helper is not, because it hides an assertion and makes it easy
to duplicate table mechanics across entity suites. Check those mechanics at the
component tier.

Put routing and loaders in `src/client/routes/`. Key `loaderDeps` by the values that
change the fetched data.

## Reviewing test scope

Choose test granularity according to the claim and the seam it crosses. Pure reducers
let you cover transition matrices in Node. Component tests check the controls that invoke
those transitions. Browser journeys check identity, URL state, and navigation through
the app. The travellers example applies this split to a second entity without copying
the bookings browser mechanics suite.

## Living documentation

Use [executable-stories](https://github.com/jagreehal/executable-stories) to generate
reports from test runs. Keep `story.given / when / then` descriptions alongside the
assertions, and update both in the same change, whether you edit them yourself or use a
coding agent.

You can review step text in the same diff as the code it describes. Embed runtime values
through string interpolation and attach data with `story.json` or `story.code`.
For example, `bookings-list.story.test.ts` records the per-agency tally from the run.
The report then includes the values you exercised without a separate wiki update.

| Report                               | Generated by     |
| ------------------------------------ | ---------------- |
| `docs/unit-integration-stories.html` | `pnpm test`      |
| `docs/e2e-stories.html`              | `pnpm test:e2e`  |
| Storybook UI                         | `pnpm storybook` |

An executable story can also carry a ticket, which keeps product work, tests, and docs
pointing at the same thing:

```ts
story.init(testInfo, { ticket: 'ENG-101', tags: ['e2e', 'mock'] })
```

## Quickstart

```bash
pnpm install

pnpm test                  # unit + integration, offline, no model needed
pnpm test:component        # component claims in headless Chromium
pnpm test:storybook        # every story renders (smoke check)
pnpm test:e2e              # browser journeys, route mocks or HAR replay
pnpm test:e2e:antipattern  # duplicate browser mechanics, opt-in
pnpm typecheck             # regenerates the route tree, then tsc

pnpm dev             # the real app; start Ollama first: ollama run llama3.2
VITE_MSW=true pnpm dev   # the app against shared MSW mocks
```

Run the committed tests offline without a model or hosted API key. Bookings and
travellers use deterministic in-process seed data. For live chat in `pnpm dev`, start
Ollama with `ollama run llama3.2`; use `VITE_MSW=true` to run against mocks.
