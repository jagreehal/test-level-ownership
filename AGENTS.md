<!-- intent-skills:start -->
## Skill Loading

Before editing files for a substantial task:
- Run `pnpm dlx @tanstack/intent@latest list` from the workspace root to see available local skills.
- If a listed skill matches the task, run `pnpm dlx @tanstack/intent@latest load <package>#<skill>` before changing files.
- Use the loaded `SKILL.md` guidance while making the change.
- Monorepos: when working across packages, run the skill check from the workspace root and prefer the local skill for the package being changed.
- Multiple matches: prefer the most specific local skill for the package or concern you are changing; load additional skills only when the task spans multiple packages or concerns.
<!-- intent-skills:end -->

# Project context

A reference repo that teaches **test-level ownership**: four levels, each owning
exactly one job, and leaves the others alone unless an exception catches a failure
no cheaper level can. Read `README.md` for the rules and
`CONTEXT.md` for the domain vocabulary. This file holds the durable setup and
decision record.

## Stack

| Concern | Choice |
| --- | --- |
| UI | React 19 + Vite 8 (SPA) |
| Routing | **TanStack Router** (file-based, `@tanstack/router-plugin`) |
| Styling | Tailwind 4 + shadcn **aria-nova** (React Aria) primitives in `src/components/ui` |
| Server | Hono — vite middleware in dev, `src/server/node.ts` in prod |
| AI | Vercel AI SDK, Ollama (`llama3.2`) locally |
| Validation | Zod 4 |
| Unit / integration | Vitest (node) |
| Component | Vitest 5 browser mode (Chromium via Playwright) for claims; Storybook 11 for states. Both import a shared `*.test-data.ts`; a test never imports its stories. See README → Where the claim lives |
| Browser | Playwright. `e2e/full/` replaces nothing; `e2e/mocked-model/` and `e2e/record-replay/` replace the chat seam. Put a new spec in the directory naming what it swaps out, and never add a route mock to `e2e/full/` |
| Living docs | `executable-stories` |

## Scaffolding provenance

TanStack tooling was introduced by scaffolding a blank app in a scratch
directory and merging the result in, rather than adopting the generated project
wholesale (this repo predates the router and already had its own Vite + Hono +
Storybook + Playwright setup).

Exact commands used:

```bash
# in a scratch directory, NOT the repo root
npx @tanstack/cli@latest create my-tanstack-app --agent --package-manager pnpm --tailwind

# then, in the scaffold
npx @tanstack/intent@latest install
npx @tanstack/intent@latest list
npx @tanstack/intent@latest load @tanstack/router-core#router-core/search-params
```

Note: `--tailwind` is deprecated and ignored — Tailwind is on by default in
current TanStack scaffolds.

### What was merged in

- `@tanstack/react-router`, `@tanstack/router-plugin`, `@tanstack/router-cli`
- `@tanstack/react-router-devtools`, `@tanstack/react-devtools`
- `tanstackRouter({ target: 'react', autoCodeSplitting: true })` in
  `vite.config.ts`, ordered **before** `react()`
- `tsr.config.json` pointing at this repo's layout (`src/client/routes`,
  generated tree at `src/client/routeTree.gen.ts`)
- file-based routes under `src/client/routes/`, `getRouter()` factory in
  `src/client/router.tsx`, `RouterProvider` in `src/client/main.tsx`
- `generate-routes` script; `typecheck` regenerates the tree first

### What was deliberately NOT adopted, and why

The CLI emits a **TanStack Start** scaffold (SSR). This repo is a client-rendered
SPA whose `/api` surface is a Hono app mounted as vite middleware, and whose
whole point is teaching test levels rather than demonstrating a server framework.
Adopting Start would have meant replacing that server story and rewriting the
chat streaming path, changing the subject.

So the following parts of the scaffold are intentionally absent:

- `tanstackStart()` vite plugin, SSR / streaming SSR, `RouterServer`
- `shellComponent` with a full `<html>` document — `index.html` still owns the
  document shell, and `__root.tsx` renders a plain layout
- `createServerFn` server functions and route-level `server` handlers — the Hono
  app in `src/server/api.ts` remains the only API surface
- the scaffold's generated `Header`/`Footer`/`ThemeToggle` components and its
  landing-page markup and design tokens
- `src/styles.css` (this repo uses `src/style.css`) and the `#/*` import alias
  (this repo uses `@/*`)

Everything the user asked for — React, the blank starter, the default toolchain,
TanStack Router, TanStack Intent — is represented. Only Start's server-side
layer is not, for the reason above.

## Layout

```text
src/
  lib/                pure logic                    → unit
    bookings.ts         scope / filter / sort / paginate
    travellers.ts       same for the second entity
    list-index.ts       the index-page state machine
    chat-surface.ts     composer / busy / submit phase
  tools/              tool modules + adapters       → integration
  server/             Hono API + agent + seed data  → integration
  client/
    routes/           TanStack file routes          → executable story
    components/       product surfaces + stories    → component
tests/
  unit/               level 1
  integration/        level 2
e2e/
  full/               level 4, nothing replaced (end to end)
  mocked-model/       level 4, /api/chat authored via page.route
  record-replay/      level 4, HAR replay
  anti-patterns/      deliberately-wrong specs, skipped by default
  pages/              page objects (locators + navigation)
```

## Commands

```bash
pnpm install
pnpm generate-routes          # regenerate src/client/routeTree.gen.ts
pnpm typecheck                # regenerates the route tree, then tsc
pnpm lint                     # oxlint with the auto-anti-slop preset (oxlint.config.ts)
pnpm test                     # unit + integration, node, offline, no model
pnpm test:component           # component claims (src/**/*.test.tsx), headless Chromium
pnpm test:storybook           # every story renders (smoke check)
pnpm test:e2e                 # browser journeys
pnpm test:e2e:antipattern     # the over-testing demo, opt-in
pnpm explore                  # Bombadil exploration; needs `pnpm build && PORT=5197 pnpm start`
pnpm dev                      # real app; needs `ollama run llama3.2` for chat
VITE_MSW=true pnpm dev        # app against shared MSW mocks, no model needed
```

## Environment variables

Nothing is required to run the committed test suite — all four levels are offline
and model-free. See `.env.example`.

| Variable | Needed for | Notes |
| --- | --- | --- |
| *(none)* | `pnpm test`, `test:component`, `test:storybook`, `test:e2e` | fully offline |
| `VITE_MSW=true` | `pnpm dev` without a model | serves `/api/chat` from MSW |
| `ANTHROPIC_API_KEY` | hosted model instead of Ollama | only if you swap the provider |
| `RECORD=1` | `pnpm test:e2e:record` | captures fresh HARs, needs a live model |
| `SHOW_ANTIPATTERN=1` | `pnpm test:e2e:antipattern` | un-skips the demo specs |
| `PORT` | `pnpm start` | prod server port, default 5173 |

Chat needs a local model: `ollama run llama3.2`. Bookings and travellers need
nothing — the data is deterministic in-process seed data.

## Key architectural decisions

1. **Search params are the source of truth for viewer and query.** `viewer` is
   declared on the root route (global, inherited everywhere); `q` on the
   `/bookings` and `/travellers` layout routes. An executable story can therefore
   land on `/bookings?viewer=agent-south` and assert tenant scope without driving
   a login journey it does not own.
2. **Zod 4 schemas go straight into `validateSearch`.** No `zodValidator()`
   wrapper and no `fallback()` — Zod 4 implements Standard Schema, so `.catch()`
   supplies defaults. A junk `?viewer=` value degrades to the default instead of
   erroring, so a stale bookmark still renders.
3. **Index and chat composer state machines are pure reducers**
   (`src/lib/list-index.ts`, `src/lib/chat-surface.ts`), not piles of `useState`
   plus effects. Interaction bugs — a debounce settling after the user ticks a
   row, a double-submit while streaming — become unit assertions instead of
   browser flake.
4. **Row visibility is a pure function applied twice.** `visibleTo()` is enforced
   by the server (`src/server/api.ts`) and re-applied by the client for
   rendering. Never treat the client copy as enforcement.
5. **Search, sort and pagination are NOT in the API.** `/api/bookings` and
   `/api/travellers` return everything the viewer may see; the rest are pure
   functions over that array, run client-side because at demo scale that keeps
   search instant. This is a product choice, not a testing one: on the server they
   would stay pure and unit-testable. A large real dataset should page on the server.
6. **Route loaders own data fetching, keyed by `loaderDeps` on `viewer` only.**
   `q` filters client-side, so keying on it would refetch per keystroke.
   `defaultPreloadStaleTime: 0` — a stale list served across a viewer switch
   would be a scope leak wearing a cache's clothing.
7. **The detail route fails closed.** Its loader refetches under the viewer's own
   scope and throws `notFound()`, so a valid id from another agency does not
   render.
8. **Page objects here expose locators and navigation.** A local constraint, not a
   universal rule: a small domain action that hides no assertion is fine. Banned are
   helpers that assert, or that make generic table mechanics free to repeat — see
   the list at the top of `e2e/pages/bookings-index.page.ts` (and the travellers
   twin). Such a helper is an amplifier for duplicate browser coverage.
9. **A second index must not grow a second browser table suite.** Travellers
   reuses `list-index`, so its transitions are owned once by the unit tier. Its
   markup is a copy, so `TravellersTable.test.tsx` checks only that each control
   dispatches (wiring, not mechanics); delete it once an `IndexTable` is shared.
   Its e2e file is journey-only (scope, empty gate, nav). That is the pedagogical claim bookings makes, proved in-repo.

## Known gotchas

- **`tsr` is ambiguous.** `npx tsr generate` resolves to an unrelated npm package
  (`ts-remove-unused`) and fails with `Cannot read properties of undefined
  (reading 'readFile')`. Use `pnpm generate-routes`, or
  `./node_modules/.bin/tsr generate`.
- **Plugin order matters.** `tanstackRouter()` must come before `react()` in
  `vite.config.ts` or codegen and code-splitting misbehave.
- **`routeTree.gen.ts` is committed** and regenerated by `pnpm typecheck`. If
  types go strange after adding a route, regenerate before debugging.
- **React Aria `Select` portals its listbox outside the story canvas.** In play
  functions query options with `within(document.body)`, not
  `within(canvasElement)`.
- **Aria Select uses `selectedKey` / `onSelectionChange`, not `value` /
  `onValueChange`.** Selection keys are `Key | null`, so coalesce before writing
  into search params (`next == null ? DEFAULT_VIEWER_ID : String(next)`). Give
  each `SelectItem` an `id` (and `textValue` when children are not plain text).
- **Label an Aria `Select` with its own `<Label>` inside the `<Select>`.** The
  trigger sets `aria-labelledby`, which overrides an outside `<label htmlFor>`.
  React Aria logs a missing-label warning when you get this wrong.
- **Aria `Button` uses `onPress` / `isDisabled`, not `onClick` / `disabled`.**
  DOM event names still appear on plain HTML elements; shadcn Button wrappers
  need the Aria API.
- **Catalogue remount.** `.storybook/preview.tsx` keys the decorator with
  `storyId` so switching stories (or Reload) drops local React state. Without
  it, Chat messages and table selection leak between catalogue entries. Use
  Storybook's Reload toolbar button to reset after interacting within one story.
- **`play` reaches a state; it never asserts.** A `play` drives the UI into the
  named state for the catalogue. Every `expect` lives in a `.test.tsx`, which
  renders the component from the shared test data and takes its own steps; it
  never imports the stories. See README → Where the claim lives.
- **Test data never reaches the app.** `*.test-data.ts` holds what stories and
  tests share; `no-restricted-imports` in `oxlint.config.ts` fails any other
  `src/` file that imports it.
- **No `vi.mock` on components.** Render the real children; a surface that
  needs isolating takes its data and handlers as props. One claim per test.
- **The seed data splits agencies unevenly on purpose (39/25 bookings, 3/2
  travellers), and that is load-bearing.** An even split makes "the count changed
  after switching agency" pass even with scope filtering disabled. Do not "tidy"
  the distribution — `tests/unit/bookings-list.story.test.ts` and
  `tests/unit/travellers-list.story.test.ts` → *Seed data shape* assert the skew.
  If you change the seed, those describe blocks tell you what you broke.
- **`vitest.config.ts` only picks up `tests/**/*.story.test.ts`.** A file named
  `*.test.ts` is silently not run.
- **Exact version pins.** `.npmrc` sets `save-exact=true`, so `pnpm add` writes
  no `^`. Keep it that way.

## Next steps

- `e2e/record-replay/` replays one captured 500 response. A second fixture for a
  tool-call failure would widen the replay path.
- No level currently owns keyboard navigation of the table (roving tabindex,
  shift-click range with the keyboard). Component tier is the right home.
- A third index entity would be the moment to extract a shared `IndexTable` —
  travellers mirrors the table chrome on purpose (see the header comment in
  `TravellersTable.tsx`). Until then, keep the two tables separate.

## Linting (auto-anti-slop)

When you finish a turn, a hook lints the files you changed with Oxlint and sends back any
errors. Fix the code; don't disable the rule or add an `oxlint-disable` comment unless the
user agrees. `npx oxlint --fix <file>` applies autofixes. Each rule is explained, with a fix,
in `node_modules/auto-anti-slop/docs/rules/`. `oxlint-suppressions.json`, if present, records
existing findings: never run `oxlint --suppress-all` to hide new ones.

Fix structural errors (import cycles, exposed fields, long or complex code) from
first principles; don't move code around to silence them. Cycles: which module belongs at
which layer? Exposed fields: what do callers do with them, and what is the
narrowest interface that serves that? Fix related errors together, not one at a time.
