# Context

This repository teaches one idea for AI product teams: split test responsibility by level, keep each level small and clear, and stop teams from arguing about overlap.

## Domain

### Template

The template is a reference repo for AI products. Teams copy its structure and its rules when they need a React app with fast feedback, living documentation, and clear seams around model and tool dependencies.

### Chat app

The sample product is a small routed travel concierge with two specialist tools:

- `weather`, which calls an upstream weather provider
- `booking`, which estimates route cost and budget fit in process

An explicit router classifies each traveller request into `weather`, `booking`,
or `general` before the chat answer is generated.

The app exists to make the seams obvious for AI teams. The model is
nondeterministic. The weather provider is external. The booking estimator is
deterministic business logic. The UI streams intermediate tool activity. Those
facts force the test levels to stay honest.

### Test levels

The repository uses four test levels. Each level owns one job.

1. `Unit`
   Tests pure logic with no network and no UI.
2. `Integration`
   Tests server orchestration and upstream contracts with mocked adapters.
3. `Component`
   Tests the variation matrix of one surface in Vitest browser mode.
   Storybook owns the states; `src/**/*.test.tsx` owns the claims about them.
   See README → Where the claim lives.
4. `Executable story`
   Tests one user journey across surfaces in Playwright. Split by what each spec
   replaces: `e2e/full/` replaces nothing and carries the end-to-end claim,
   `e2e/mocked-model/` replaces `/api/chat`, `e2e/record-replay/` replaces the server
   with a recording. A test is end to end up to the first seam that was swapped out.

### Example vs property

Test level is one axis: how much of the system a test runs. Style is another.
An *example-based* test pins a named case ("given these rows, expect this
order"). A *property-based* test states a rule for any input or action sequence
and lets a generator search for a counterexample. The four levels say where a
claim lives, not which style proves it. Most tests here are examples;
`tests/unit/list-properties.story.test.ts` holds unit-level properties
(fast-check) over the same pure functions.

### Exploration

Bombadil random-walks the built app and checks properties in every state
(`e2e/explore/`, `pnpm explore`). It is a discovery lane, not a fifth level:
it owns no claim in the ledger. A violation is fixed and then pinned at the
cheapest level that reproduces it.

### Bookings index

The second sample surface is a tenant-scoped list of trip bookings: a shared table
(sort, pagination, page size, row selection), search, an onboarding empty-state
branch, and a detail page.

It exists because the chat surface alone does not exercise the failure modes of an
index page — the most-copied surface in a product, and the place where browser
coverage duplicates fastest. Row data is deterministic in-process seed data, so
every level runs offline with no model.

### Travellers index

The third sample surface is a tenant-scoped list of travellers. It exists to prove
the claim bookings makes: adding a second index must not require a second browser
suite for table mechanics. The sort / page / select transitions are owned once,
by the reducer's unit tests and `BookingsTable.test.tsx`. The travellers markup is
still a copy, so `TravellersTable.test.tsx` owns only its wiring: each control
dispatches. Travellers executable stories own only scope, the
empty-tenant gate, and nav that keeps `?viewer=`.

### Viewer

A viewer is who is looking: an id, a role (`traveller`, `agent`, `admin`), and an
agency. The viewer decides which rows exist. Held in the `?viewer=` search param so
an executable story can assert tenant scope without driving a login journey it does
not own. The server enforces scope regardless of what the URL claims.

### Surface

A surface is one user-facing area that can render many states without navigation.
In this repo: the chat screen, the bookings index, and the travellers index.

### Journey

A journey is a user path across time. It starts with intent, crosses one or more seams, and ends in an observable outcome. Executable stories own journeys.

### Variation matrix

The variation matrix is the full set of meaningful states for one surface. Empty, streaming, tool result, and error are part of the chat surface's variation matrix.

### Ticket

A ticket is a work item from the team's planning system. Executable stories map to tickets because they describe user-visible behaviour.

## Seams and adapters

### Router seam

`routeTripRequest(input, { model | classify })` is the seam for specialist
routing. Production uses a model-backed router. Tests can inject a deterministic
classifier.

### Model seam

`createChatAgent(model, category)` is the seam for the specialist language
model. Production uses Ollama. Integration tests use a mocked model adapter.

### Weather seam

`getWeather(location, { fetch })` is the seam for the upstream weather provider. Production uses platform `fetch`. Integration tests use an MSW-backed adapter.

### Booking seam

`quoteTrip(origin, destination, budget)` is the seam for deterministic transport
and budget logic. Unit tests own this seam.

### UI stream seam

`src/msw/ui-stream.ts` defines the shared stream fixtures for mocked chat responses. Storybook, Playwright, and test helpers reuse this seam so mocks do not drift.

### Scope seam

`visibleTo(bookings, viewer)` is the seam for row visibility. It is a trust
boundary, applied by the server in `src/server/api.ts` and re-applied by the client
only for rendering. Unit tests own the rule; integration tests own the server's
enforcement of it through the real handler; an executable story owns the fact that
the chain is wired together.

### List seam

`filterBookings`, `sortBookings` and `paginate` in `src/lib/bookings.ts` are the
seam for list presentation. Pure functions over the already-scoped rows, run
client-side because at demo scale that keeps search instant. Placement is a product
choice, not a testing one: moved to the server they would stay pure and unit-testable.

### List state seam

`listIndexReducer` in `src/lib/list-index.ts` is the seam for index-page
interaction: search debouncing, sorting, paging, and row selection as pure state
transitions. Interaction bugs that look like races live here, where they are unit
assertions rather than browser flake.

### Chat surface seam

`chatSurfaceReduce` in `src/lib/chat-surface.ts` is the seam for composer and
phase rules on the chat UI: empty/busy submit guards, draft clear on send,
suggestion visibility, and preserving `submitted` vs `streaming` on the submit
button. `useChat` still owns messages and the real stream; this module owns only
what used to hide as ad-hoc `useState` in `Chat.tsx`.

## Invariants

- A unit test does not prove orchestration.
- An integration test does not prove a full browser journey.
- A component test stays on one surface.
- An executable story does not re-assert the variation matrix.
- Shared mocks live in one place when more than one level depends on them.
- Living documentation comes from real test runs, not hand-written prose.
- A level only owns what it asserts. A story with no `play` function is
  documentation, not coverage.
- Generic table mechanics are owned once, by the component tier — never once per
  entity in the browser.
- A page object never hides an assertion or makes generic mechanics free to repeat.
  Here they hold locators and navigation; a small domain action is fine elsewhere.
- A trust boundary is proved on the server side, not only through the UI.
- An arbitrary wait (a sleep, or a retry wrapped round an action until it works) is
  a smell, not a fix: the logic under it usually wants extracting into a state
  machine. Bounded polling for something genuinely asynchronous, such as a web-first
  assertion or `expect.poll` on a real background job, is fine.
- These are defaults, not laws. An exception earns its place by the extra failure
  it can catch, not by repeating a claim another level already makes.
- One capability may cross several levels only when each level owns a different
  claim at a different seam. The scope rule, server enforcement, and browser
  wiring are separate behaviours; repeating the same claim in a more
  expensive runner is not.

## What teams should learn here

- Pick the shallowest level that proves the behaviour.
- Mock at the seam you do not own.
- Record and replay when a real conversation matters more than authored fixture data.
- Link executable stories to tickets so product work, tests, and docs stay aligned.
- Treat the router and model seams as product seams, not just technical dependencies.
- If *business logic* is only reproducible at level 4, the logic is at the wrong level,
  and that is not a reason for the test to live there. Behaviour that genuinely needs
  browser machinery (focus, scroll, `ResizeObserver`, CSS, pointer capture, history,
  native form behaviour, the a11y tree) is already at the right level.
- Assert on identity, not on counts, when proving a filter or a scope. Evenly
  split fixtures make count assertions pass while the filter is broken.
- A manual test case is acceptance criteria, not a test plan. Place each numbered
  validation at its own level rather than automating the script end to end — see
  `docs/decomposing-a-manual-test-case.md`.
