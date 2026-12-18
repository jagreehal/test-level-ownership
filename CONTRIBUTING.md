# Contributing

Use this file when you add coverage, move code, or teach an AI product team how to extend the template.

## First rule

Pick the lowest test level that proves the behaviour.

If you need this repo's vocabulary, read [CONTEXT.md](./CONTEXT.md) first.

This repository is for AI product teams. Keep model seams, tool seams, and streaming UI states explicit in both code and docs.

## Where should this test go?

Ask the questions in order:

1. Are you proving pure logic with no UI and no network?
   Put it in `tests/unit`.
2. Are you proving orchestration across modules or an upstream contract?
   Put it in `tests/integration`.
3. Are you proving states of one surface without navigation?
   Put the claim in `src/**/*.test.tsx`, next to the surface. If the state is one a
   designer or product owner would open, put its data in a `*.test-data.ts` that the
   story and the test both import, so it exists once. A `play` function only reaches
   a state; it never asserts, and a test never imports its stories. See
   [Where the claim lives](README.md#where-the-claim-lives).
4. Are you proving one user journey in a real browser?
   Put it in `e2e`.

If more than one answer feels true, your test probably sits too high. Move down until one level owns the behaviour cleanly.

This rule matches the external guidance in [docs/RESEARCH.md](./docs/RESEARCH.md), especially Kent C. Dodds on integration-heavy coverage and Playwright on user-visible browser tests.

## Ownership by level

### Unit

Owns:

- parsing
- arithmetic
- usage and cost math
- small state-free helpers

Does not own:

- model orchestration
- network behaviour
- rendering

### Integration

Owns:

- agent tool loops
- upstream error mapping
- contract validation
- module collaboration behind one seam

Does not own:

- visual states
- navigation
- pixel assertions

### Component

Owns:

- empty states
- loading and streaming states
- tool cards
- error rendering
- interaction inside one surface
- the documented variation matrix that teaches the surface to future readers

Does not own:

- routing between surfaces
- end-to-end network contracts
- every possible product journey

### Executable story

Owns:

- one user-visible journey
- ticket-level behaviour
- browser wiring
- accessibility checks on the path that matters
- AI-specific user-visible behavior such as streamed answers, tool results, and graceful degradation

Does not own:

- re-checking every surface state
- re-testing helper logic
- replacing integration coverage with slower browser tests

## Mocking rules

- Mock at the seam you do not own.
- Reuse shared fixtures before writing a new one-off payload.
- Put chat stream fixtures in `src/msw/ui-stream.ts`.
- Put reusable HTTP handlers in `src/msw/handlers.ts`. Import `http` and `HttpResponse` from `msw/http` (MSW 3).
- Add a test's own network behaviour with `server.use()` or `worker.use()`; assert how the code reacts, not what the request contained.
- Use Playwright route mocks when the browser journey matters.
- Use HAR replay when you need a real captured conversation or a production regression.

## File placement

- `src/lib/*`: pure logic
- `src/tools/*`: tool modules and upstream adapters
- `src/server/*`: API and agent orchestration
- `src/client/*`: product surface and surface-specific stories
- `tests/unit/*`: level 1
- `tests/integration/*`: level 2
- `e2e/full/*`: level 4 with nothing replaced
- `e2e/mocked-model/*`: level 4 with `/api/chat` authored
- `e2e/record-replay/*`: level 4 with HAR replay

## Keep the teaching detail

When you edit docs or stories:

- keep named examples from the current repo, not only abstract rules
- prefer showing one surface story and one leaf story over adding more theory
- keep stories and component tests readable enough that a team can learn the testing level by reading the file
- keep the AI-product detail in view: model output, tool invocation, streaming, fallback, and recovery

## Before you open a PR

Run the level that matches your change:

```bash
pnpm test:unit
pnpm test:integration
pnpm test:component
pnpm test:storybook
pnpm test:e2e
pnpm typecheck
```

When an executable story verifies a work item, add its ticket id to `story.init`.
The committed `ENG-*` ids are illustrative; no external tracker is required.
