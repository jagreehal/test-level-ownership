# Decision examples

Use these examples after mapping the target repository's test tools and paths.
The test shapes travel across frameworks; the file names do not.

## Positive mappings

| Atomic claim | Test shape | Reason |
| --- | --- | --- |
| `sortRows()` orders references ascending and descending | Unit | Pure function over fixed input |
| A sort-header click toggles row order and `aria-sort` | Component | One-surface interaction and accessibility state |
| Selection survives a no-op search transition | Unit | State-machine invariant with no timer |
| A client maps provider JSON into a domain object | Integration | Real parse path against a controlled boundary |
| An HTTP handler excludes another tenant's records | Integration | Server-side authorization enforcement |
| A tool card renders running, result, and error variants | Component | One surface's variation matrix |
| Any failed tool call keeps its error text hidden until opened | Component, as a property | A rule over every error text, not one named case |
| A search query survives route navigation and reload | End-to-end | Router and application wiring |
| Switching viewer changes server-scoped rows on screen | End-to-end | Identity, handler, transport, and rendering chain |
| A deep link outside the viewer's scope fails closed | End-to-end | Routed application enforcement |

## Split one capability into claims

| Capability | Atomic claim | Owner |
| --- | --- | --- |
| Sorting | Comparison function produces the expected order | Unit |
| Sorting | Header interaction toggles order and accessibility state | Component |
| Tenant scope | Visibility rule returns allowed records | Unit |
| Tenant scope | Server handler enforces the rule | Integration |
| Tenant scope | Viewer identity produces the scoped rendered page | End-to-end |
| Export | Domain rows map to export rows | Unit |
| Export | Completion dispatches notification and email effects | Integration |
| Export | Toast and notification variants render | Component |
| Export | User requests and downloads the export | End-to-end |

## Common misplacements

| Proposed test | Choose instead |
| --- | --- |
| Repeat a pure parser assertion through a UI harness | Own the parser at Unit |
| Assert each spinner, empty state, and error variant in a journey | Own the matrix at Component |
| Repeat shared table sorting and pagination for each entity in a browser | Own the shared interaction once at Component |
| Fake cross-route navigation in a component harness | Own navigation at End-to-end |
| Assert inside a story's `play` function | Reach the state in the story; own the claim in the component test file |
| Add a story for each behaviour ("search ignores whitespace") | Keep stories for states a person opens; own behaviours in tests |
| Assert that a request was sent with a given header or body | Make the mocked endpoint reject a bad request as the server would; assert the outcome |
| `vi.mock` a child component to isolate its parent | Render the real children; pass data and handlers as props |
| Stabilize a selection race with browser waits | Extract and own the state transition at Unit |
| Automate every validation in a manual script as one journey | Split the script into atomic claims, then classify each |
| Extract a helper only so a test can run at a lower level | Keep the broader test if the helper would exist only for the test |

## When the higher test earns its place

A browser test for shared table controls duplicates the component test when the
controls only change client state. Keep the browser test when a click reaches
something the component harness replaces: a route loader, URL persistence, or a
server-side query. Name that failure in the test.

For a component versus end-to-end decision, ask whether the claim requires
router, page-load, platform, or cross-surface wiring. Component owns the claim
when it does not; End-to-end owns it when it does.
