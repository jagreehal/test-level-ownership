---
"testing-levels": patch
---

Stories show states and tests own the claims. Stories and Vitest browser-mode tests share data through `*.test-data.ts` modules, which a lint rule keeps out of app code. Tests render components themselves and never import stories, `play` only reaches a state, and `Chat.test.tsx` renders `Chat` with its MSW handlers. `WeatherToolPart` gains two fast-check properties, the docs and the choose-test-level skill describe the file roles, and `build-tested-components` is updated.
