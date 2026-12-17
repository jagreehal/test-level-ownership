# Decomposing a manual test case

One checkbox on the ticket said **Automated**. Underneath it sat thirty lines of
click-path, two user roles, and four numbered validations, the third of which
asked someone to verify a copyright symbol.

You know the room it came from. A QA engineer had the product open in one window
and the test management tool in the other, and wrote down what they did and what
they saw. That is a good test case. It entered the backlog as one row, was
estimated as one row, and arrived in the sprint as one row — and somewhere in
that journey "one test case" quietly became "one test".

That slippage is the villain, and it has a track record. It produces browser
suites that run for twenty minutes, go red on Tuesdays for reasons nobody
diagnoses, and — the expensive part — cannot name which of the nine things they
check is the broken one. It resists the obvious fixes, because every obvious fix
is timing-shaped: a retry around the flaky step, a longer wait for the queue, a
polling loop on the mailbox. Each one goes green locally, ships, and comes back.
None of them was ever a timing problem.

The two worked examples in the README start from a seam and ask which level owns
it. This one starts where the work actually starts: a click-path handed over with
"automate this" on top. It is a real shape — an async export with a toast, a
notification, an email, and a spreadsheet — restated in this repo's domain.

## The test case as it arrives

> **Validate Bookings Export — All (Automated)** · Smoke · Priority: Medium
>
> Preconditions: access to the dev and staging environments; valid **Agency**
> and **Admin** client credentials.
>
> **Agency client**
>
> 1. Log in as an agency client
> 2. Select the client from the client search bar
> 3. Go to Contracts → Bookings
> 4. Click Export
>
> **Admin client** — same four steps.
>
> Then validate:
>
> 1. Success toast reads *"Your report will be sent to you shortly"*
> 2. Notification bell shows *"Bookings Export Ready"*, *"Your Bookings Export
>    for &lt;Client Name&gt; is Ready to Download"*, and a Download button
> 3. An email arrives with that subject, that body, a Download button, a support
>    contact line, a sign-off, and a footer reading
>    *"© &lt;YYYY&gt; Example. All rights reserved."* plus a postal address
> 4. All bookings are present in the downloaded `.xlsx`

One ticket. One "Automated" checkbox. It looks like one Playwright spec.

## What is actually in it

Count the assertions and the systems they cross:

| # | Assertion | System it actually lives in |
| --- | --- | --- |
| 1 | Toast copy | one UI surface, one state |
| 2a | Bell renders title, body, Download | one UI surface, one state |
| 2b | A finished job *produces* that notification | server job → notification store |
| 3a | Email subject and body copy, footer year | a template function |
| 3b | The email is actually dispatched on completion | server job → mail seam |
| 4a | A booking row becomes a spreadsheet row | pure logic |
| 4b | *Which* bookings — this client's, all of them | trust boundary |
| 4c | The file downloads and opens | browser + file |

Nine behaviours, five owners. Automating the script as written puts all nine in
a browser, twice (once per client type), behind an async job. That suite is slow,
flaky, and — the expensive part — it still would not tell you *which* of the nine
broke when it goes red.

## Where each one goes

Walk the README's flowchart per assertion, not per ticket.

### Level 1 — Unit

**4a, the row builder.** `buildExportRows(bookings)` is a pure function: domain
objects in, sheet rows out. Column order, header labels, date and money
formatting, empty-optional handling. This is the same shape as `filterBookings`
and `sortBookings` in `src/lib/bookings.ts`, and it belongs beside them.

**3a, the email template.** `renderExportEmail({ clientName, downloadUrl }, { now })`
returns a subject and a body. Every string in validation 3 is asserted here, in
milliseconds, with no mailbox:

```ts
const email = renderExportEmail(
  { clientName: 'Aurora Travel', downloadUrl: 'https://…/d/abc' },
  { now: new Date('2031-02-01T00:00:00Z') },
)
expect(email.subject).toBe('Your Bookings Export for Aurora Travel is Ready to Download')
expect(email.body).toContain('© 2031 Example. All rights reserved.')
```

The `© <YYYY>` line is the tell. In a browser test that assertion is either
hardcoded (breaks on 1 January) or computed from the system clock (asserts
nothing — the same expression that renders it). Injected clock, unit test, done.
Anything the test has to *recompute* to check is not being checked.

**4b, the scope rule.** `visibleTo(bookings, viewer)` already exists and already
has a unit test. The export must route through it rather than re-querying — one
of the two client types in the ticket exists precisely because someone worried
these could diverge.

### Level 2 — Integration

**2b and 3b, the job's effects.** Run the real export job through the real
handler with the mail transport mocked at the seam — the same move
`tests/integration/bookings-api.msw.story.test.ts` makes for the API. One test,
three assertions: a notification row was written for the requesting viewer, one
email was dispatched to their address, and the download link points at the
generated artefact.

**4b again, at the boundary.** Ask the server for an agency viewer's export and
assert on *identity*: the north agency's references are present, the south
agency's are absent. Not counts. The repo's seed data is deliberately skewed
39/25 for exactly this reason — with an even split, "the row count changed"
passes while the scope filter does nothing. "All bookings exported" is the most
dangerous phrasing in the whole ticket, because the obvious automation of it is a
count, and a count is what a broken filter passes.

This is also where an export of an empty result set gets decided, and where
"what happens if the job fails" gets a defined answer instead of a hung
notification bell.

### Level 3 — Component

**1 and 2a, the pixels.** The toast is a state of the export button
(`idle → requested → toast`). The notification item is a prop-driven leaf with
title, body, and a Download button, plus its unread and read variants and its
"export failed" variant. Both are states a person would open, so the story shows the
test data and a `.test.tsx` renders the same test data to own the claim, in the pattern
`WeatherToolPart.stories.tsx` and `WeatherToolPart.test.tsx` use together
([Where the claim lives](../README.md#where-the-claim-lives)):

```tsx
// NotificationItem.test-data.ts — the data, shared
export const exportReady = { kind: 'export-ready', clientName: 'Aurora Travel', href: '/d/abc' } as const

// NotificationItem.stories.tsx — the state, browsable at localhost:6006
export const ExportReady: Story = { args: exportReady }

// NotificationItem.test.tsx — the claim, in the project the rest of the suite watches
test('a ready export offers a download', async () => {
  await render(<NotificationItem {...exportReady} />)

  await expect.element(page.getByText('Bookings Export Ready')).toBeInTheDocument()
  await expect.element(page.getByRole('link', { name: /download/i })).toBeVisible()
})
```

Copy assertions are cheap here and expensive in a browser, because here they need
no login, no job, and no waiting. The ticket's copy checks are a component
concern that happened to be discovered by someone with a browser open.

### Level 4 — Executable story

One journey, one spec:

> An agency user exports their bookings, sees the request acknowledged, and
> downloads the file from the notification.

```ts
test('agency user exports bookings and downloads the file', async ({ page }, testInfo) => {
  story.init(testInfo, { ticket: 'ENG-412', tags: ['e2e', 'mock', 'export'] })

  await bookings.goto('agent-north')
  await page.getByRole('button', { name: 'Export' }).click()
  await expect(page.getByRole('status')).toHaveText(/sent to you shortly/i)

  await page.getByRole('button', { name: /notifications/i }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: /download/i }).click()
  expect((await download).suggestedFilename()).toMatch(/\.xlsx$/)
})
```

That proves the one thing no lower level can: the chain is wired together and a
real browser gets a real file. It does not re-assert the toast wording, the
notification copy, the email, or the sheet contents — those are owned, and rule 1
forbids re-proving them here.

## The four traps in the original script

**Two client types, two journeys.** The ticket repeats itself for Agency and
Admin. The difference between them is *which rows they get* — one line in
`visibleTo`, already unit tested, already enforced server-side. Two browser
journeys buy nothing the unit test does not, and establish the pattern that every
future role gets its own browser copy. Same failure mode as the per-entity table
mechanics in `e2e/anti-patterns/`: cheap to add, and the cost lands on the fifth
one. The travellers index in this repo is the counter-example — a second entity
shipped without a second copy of those browser clicks.

**The async job invites a polling loop.** "Click Export, then wait for the bell"
is where `waitForTimeout` and retry loops get written. Rule 4 applies: control
the seam instead. Run the job inline in test mode, or route-mock the
notifications endpoint — the browser story owns the wiring, not the queue's
timing. If the queue's timing is genuinely what you need to prove, that is an
integration test with a fake clock, not a browser one.

**Email in a browser test is a category error.** Automating validation 3 as
written means polling a mailbox from Playwright: the slowest, flakiest assertion
available, guarding string constants. Split it and both halves get boring — the
copy is a pure function (level 1), the dispatch is a mocked transport (level 2).

**"All bookings" wants to be a count.** It is a filter proof. Assert identity.

## What no level here owns

Worth writing down, because these are the parts of the ticket automation cannot
absorb, and pretending otherwise is how a green suite starts lying:

- **Deliverability.** That the email leaves your infrastructure and lands in an
  inbox is a monitoring and provider concern, not a test-suite one.
- **Excel itself.** That the `.xlsx` opens correctly in Excel, Numbers, and
  Sheets is a one-off manual or contract check against the writer library, not a
  per-build assertion.
- **Environment parity.** "Works on dev and staging" is a deploy-verification
  question. A test suite proves behaviour; a smoke check proves an environment.
- **The login and client-select preamble.** It is setup, not coverage. Stored
  auth state and a viewer param, as `/bookings` already does. If logging in is
  itself the behaviour under test, that is a different ticket with its own story.

### The tempting infrastructure, and why it stays out

Two tools get proposed at exactly this point, and both are the wrong rung.

**A real mail server** (docker-mailserver, or any Postfix-and-Dovecot stack) to
assert validation 3 end to end. It proves your app can talk to a mail server you
configured yourself, which was never the risk. The copy is a pure function and
the dispatch is a mocked transport; what is left over — SPF, DKIM alignment at
the receiving provider, sending reputation — is not something a container you own
can observe. That is monitoring. If you want a human-readable inbox while
developing, Mailpit is one binary and an HTTP API. Reach for a production mail
stack when you are running mail, not when you are testing a `send()` call.

**A real spreadsheet client** to assert validation 4. The row builder is unit
tested and the download is proved in the browser story. That the bytes open
cleanly in Excel, Numbers and Sheets is a one-off check against your writer
library, not a per-build assertion, and no CI runner has Excel on it anyway.

The general rule: when a validation tempts you toward infrastructure, ask what
the infrastructure would prove that the seam below it cannot. Usually the answer
is "the third-party works", and you are not the one testing that.

## The triage, as a habit

For every numbered validation in a manual test case, in order:

1. **Is it a string, a shape, or a calculation?** → unit. Inject anything
   ambient (clock, ids, locale) rather than reading it back.
2. **Is it "system A caused effect B"?** → integration, with the far side mocked
   at the seam you do not own.
3. **Is it a state of one surface?** → component: a story shows it, and a
   `.test.tsx` owns the claim. A story without a test owns nothing.
4. **Does it need a real browser to be true at all?** → one executable story,
   and only for the part that is genuinely browser-shaped.

Nine assertions in, eight tests out: two unit, two integration, three stories,
one browser journey — and every red result names its own cause.

## What crosses more than one service

One boundary is worth naming because this repo does not own it. Everything above
runs in a single app: one Hono handler, one in-process store, one browser. When
the export job crosses three deployed services before the notification appears,
the orchestration between them has its own level — chained API calls, below the
browser, above integration. That argument, with a mutation matrix proving each
layer catches defects the other misses, lives in
[test-the-journey-not-the-dom](../../../node-examples/test-the-journey-not-the-dom).
The level table here stops at one service on purpose.

## Back to the checkbox

The ticket was never wrong. It is a *user-facing description of a feature*,
written by the person best placed to write one, and every line of it belongs in
the suite somewhere. What it is not — what no manual test case has ever been — is
a test plan. The click-path is how a human reaches the behaviour, not evidence
that the behaviour and the path are the same size.

So the **Automated** checkbox gets ticked. It just does not mean one spec. It
means all nine assertions are covered, each at the level that can prove it in
milliseconds, and the copyright symbol never once required a browser.
