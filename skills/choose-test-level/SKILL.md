---
name: choose-test-level
description: >-
  Selects one owning test level per atomic behaviour after inspecting a
  repository's test stack and conventions. Use this skill when deciding where a
  ticket assertion belongs, decomposing a manual test case, or resolving overlap
  between lower-level tests and browser journeys. Do not use for implementing
  tests, evaluating model quality, choosing selectors, or prescribing a test
  framework.
---

# Choose Test Level

Assign one owner to each atomic claim.

## Rules

- Each additional test must catch a distinct, plausible failure. Name that
  failure for every claim.
- Choose the cheapest level that gives reliable evidence over the life of the
  code. In most repositories that is the shallowest level.
- Keep a broader test when the extraction needed to move it down would exist
  only for the test. A test that survives refactoring can cost less to keep.
- Split a capability across levels only when each level proves a distinct claim
  at a distinct seam.
- Assertions establish ownership. A case without assertions documents behaviour.
- Move deterministic rules and state transitions below UI and browser tests.
- Separate a trust boundary into its rule, enforcement, and end-to-end wiring.
- A browser test proves wiring up to the first seam it replaces. Place it where
  the repository names that seam, and keep authorization claims in specs that
  replace nothing.

## Workflow

1. **Inspect the repository.** Read its agent instructions, test scripts,
   configuration, and representative tests. Record its names, tools, and paths
   for the four test shapes below. Finish when every available shape has a
   detected command and location.

2. **Decompose the request.** Rewrite each requested validation as one observable
   claim. Split claims joined by “and,” claims that cross seams, and tickets that
   mix UI copy with server effects. Finish when each sentence can fail for one
   reason.

3. **Choose the first test shape that can prove each claim.**

| Test shape | Use when the claim needs |
| --- | --- |
| Unit | Deterministic logic or a state transition, with no rendering or I/O |
| Integration | Collaboration across modules, a handler boundary, or an upstream contract |
| Component | Rendering or interaction within one UI surface, with no route journey. The claim goes in a test file, never in a story |
| End-to-end | Real application wiring, navigation, browser/platform behaviour, or a journey across surfaces |

Use the repository's own label, runner, and path for the chosen shape. If two
shapes fit the same claim, choose the shallower one unless the deeper test
catches a failure the shallower one misses. If none fits, split the claim or
name the missing harness. Move an assertion up only when you can name the
failure the lower level cannot catch.

For a Component claim, place the assertion in the test file beside the surface
(here `src/**/*.test.tsx`). A story only shows a state, and its `play` only
reaches one. Shared data goes in a test-data module (`*.test-data.ts`) that the
story and the test both import; a test never imports its stories. When a claim
holds for any input, state it as a property (fast-check) rather than one example.

Before classifying an index-page, trust-boundary, or browser-timing case, read
[`references/decision-examples.md`](references/decision-examples.md).

4. **Return one block per claim.**

   - **Claim:** one observable behaviour
   - **Level:** repository label and generic test shape
   - **Why:** the seam this level owns
   - **Catches:** the plausible failure this test detects and no other listed test does
   - **Place:** detected file or directory
   - **Avoid duplicating:** the overlapping assertion and level

## Validation

- Every requested validation appears as an atomic claim.
- Each claim names one owner and one detected placement.
- Each claim under a shared capability names a different seam.
- Each block names the higher-cost duplicate to omit.
- Each block names a failure that no other listed test would catch.
