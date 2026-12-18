---
"testing-levels": patch
---

Align with the MSW 3 docs. Handlers import from `msw/http`, the component setup uses `onUnhandledFrame`, and stories list their handlers directly in `parameters.msw`. The header-contract tests no longer assert on the intercepted request: the handler answers 401 without the header and the test asserts the outcome. The component setup no longer calls `worker.stop()`, as the MSW Vitest guide recommends, and the component config sets `restoreMocks: true`. The README's mocking rules and the choose-test-level examples say the same.
