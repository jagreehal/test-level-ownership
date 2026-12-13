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

- Choose the shallowest level that proves the claim.
- Split a capability across levels only when each level proves a distinct claim
  at a distinct seam.
- Assertions establish ownership. A case without assertions documents behaviour.
- Move deterministic rules and state transitions below UI and browser tests.
- Separate a trust boundary into its rule, enforcement, and end-to-end wiring.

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
| Component | Rendering or interaction within one UI surface, with no route journey |
| End-to-end | Real application wiring, navigation, browser/platform behaviour, or a journey across surfaces |

Use the repository's own label, runner, and path for the chosen shape. If two
shapes fit the same claim, choose the shallower one. If none fits, split the
claim or name the missing harness instead of moving the assertion upward.

Before classifying an index-page, trust-boundary, or browser-timing case, read
[`references/decision-examples.md`](references/decision-examples.md).

4. **Return one block per claim.**

   - **Claim:** one observable behaviour
   - **Level:** repository label and generic test shape
   - **Why:** the seam this level owns
   - **Place:** detected file or directory
   - **Avoid duplicating:** the overlapping assertion and level

## Validation

- Every requested validation appears as an atomic claim.
- Each claim names one owner and one detected placement.
- Each claim under a shared capability names a different seam.
- Each block names the higher-cost duplicate to omit.
