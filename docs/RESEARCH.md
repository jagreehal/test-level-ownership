# Research Notes

Primary sources that support the testing split used in this repository for AI product teams.

## Why the repo favors integration over a pile of unit tests

Kent C. Dodds argues for "mostly integration" because integration tests strike a strong balance between confidence and cost, and because over-testing implementation details slows refactors down.

- Kent C. Dodds, "Write tests. Not too many. Mostly integration."
  https://kentcdodds.com/blog/write-tests
- Kent C. Dodds and Testing Library, "Guiding Principles"
  https://testing-library.com/docs/guiding-principles/

Why it matters here:

- `tests/integration/` proves the agent tool loop and the weather-provider contract through real orchestration paths.
- The repo keeps unit tests for pure logic, but it does not pretend that isolated helpers prove the app works.
- For AI products, this matters even more because model-plus-tool orchestration is usually where product bugs hide.

## Why the repo uses stories for component states

Storybook defines stories as test cases for UI states and configurations, and says a story should capture the rendered state of a component, including all the interesting states it supports.

- Storybook docs, "How to test UIs with Storybook"
  https://storybook.js.org/docs/writing-tests
- Storybook docs, "What's a story?"
  https://storybook.js.org/docs/get-started/whats-a-story
- Cypress docs, "Testing Types"
  https://docs.cypress.io/app/core-concepts/testing-types

Why it matters here:

- `src/**/*.stories.tsx` owns the variation matrix of one surface.
- The chat surface stories show empty, text, tool, and error states without turning Storybook into fake navigation.
- For AI products, those states include streamed output, tool execution, and fallback UI, not only static rendering.
- Cypress's split between component and end-to-end testing supports the same ownership model from another tool ecosystem.

## Why the repo keeps Playwright focused on journeys

Playwright says automated tests should verify that the application works for end users and should avoid relying on implementation details.

- Playwright docs, "Best Practices"
  https://playwright.dev/docs/best-practices
- Cypress docs, "Testing Types"
  https://docs.cypress.io/app/core-concepts/testing-types

Why it matters here:

- `e2e/` proves user-visible paths in a real browser.
- Playwright tests do not need to re-check every chat surface state that Storybook already owns.
- For AI products, the browser journey should prove that the assistant remains usable when the model or a tool fails.

## Why the repo still keeps test levels distinct

Ham Vocke's article on Martin Fowler's site keeps the core value of multiple test granularities while warning that naming and shape can be misleading in modern frontend systems.

- Martin Fowler, "The Practical Test Pyramid"
  https://martinfowler.com/articles/practical-test-pyramid.html
- Simon Stewart, Google Testing Blog, "Test Sizes"
  https://testing.googleblog.com/2010/12/test-sizes.html

Why it matters here:

- The repo keeps multiple levels, but names their ownership directly.
- It uses frontend-specific terms like variation matrix and journey so teams can apply the model without arguing about pyramid vocabulary.
- Google's test-size framing supports the same idea that different test granularities serve different roles and benefit from explicit enforcement.

For model and agent evals — a separate verification layer for AI teams — see the sibling [testing-with-evals](../testing-with-evals) repo.
