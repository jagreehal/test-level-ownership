/**
 * Bombadil exploration spec — a DISCOVERY lane, not a fifth test level.
 *
 * Bombadil random-walks the built app (viewer switches, sort, paging, detail
 * pages, back/forward, reload) and checks these properties in every state. It
 * owns no claim in the ownership ledger: when it finds a violation, fix the bug
 * and pin it at the cheapest level that reproduces it.
 *
 *   pnpm build && PORT=5197 pnpm start
 *   pnpm explore
 */
import { always, eventually, now } from '@antithesishq/bombadil'
import { extract } from '@antithesishq/bombadil/browser'

export * from '@antithesishq/bombadil/browser/defaults'

// Restated, not imported: the oracle must not be the code under test (and
// Bombadil's resolver needs explicit file extensions, which src/ omits).
// shortcut: copies src/server/bookings-store.ts seed + VIEWERS, update both if the seed changes.
const TRAVELLER_AGENCY = new Map([
  ['Ada Okonkwo', { id: 'traveller-ada', agencyId: 'agency-north' }],
  ['Bo Lindqvist', { id: 'traveller-bo', agencyId: 'agency-north' }],
  ['Cy Ferreira', { id: 'traveller-cy', agencyId: 'agency-north' }],
  ['Di Nakamura', { id: 'traveller-di', agencyId: 'agency-south' }],
  ['Eo Marchetti', { id: 'traveller-eo', agencyId: 'agency-south' }],
])

const VIEWERS = new Map([
  ['admin-root', { label: 'Admin (all agencies)', role: 'admin', agencyId: null }],
  ['agent-north', { label: 'Agent · agency-north', role: 'agent', agencyId: 'agency-north' }],
  ['agent-south', { label: 'Agent · agency-south', role: 'agent', agencyId: 'agency-south' }],
  ['agent-empty', { label: 'Agent · agency-empty', role: 'agent', agencyId: 'agency-empty' }],
  ['traveller-ada', { label: 'Traveller · Ada Okonkwo', role: 'traveller', agencyId: 'agency-north' }],
])

// Mirrors src/client/ViewerSwitcher.tsx: a missing or junk ?viewer= falls back to admin.
const DEFAULT_VIEWER_ID = 'admin-root'

const screen = extract((state) => {
  const cells = (prefix: string, column: number) =>
    Array.from(
      state.document.querySelectorAll(`tr[data-testid^="${prefix}"]`),
      (row) => Array.from(row.querySelectorAll('td')).at(column)?.textContent.trim() ?? '',
    )

  return {
    urlViewerId: new URL(state.window.location.href).searchParams.get('viewer') ?? DEFAULT_VIEWER_ID,
    // The viewer the rendered page claims, from the switcher; null on pages without one.
    shownViewerLabel:
      state.document.querySelector('[data-testid="viewer-switcher"]')?.textContent.trim() ?? null,
    // Column 0 is the checkbox, 1 reference, 2 traveller name.
    bookingTravellers: cells('bookings-row-', 2),
    // Column 0 checkbox, 1 name.
    travellerNames: cells('travellers-row-', 1),
  }
})

const shownViewerId = () =>
  [...VIEWERS].find(([, viewer]) => viewer.label === screen.current.shownViewerLabel)?.[0] ?? null

function maySee(viewerId: string, travellerName: string): boolean {
  const viewer = VIEWERS.get(viewerId) ?? VIEWERS.get(DEFAULT_VIEWER_ID)
  const traveller = TRAVELLER_AGENCY.get(travellerName)

  if (!viewer || !traveller) {return false}

  if (viewer.role === 'admin') {return true}

  if (viewer.role === 'agent') {return traveller.agencyId === viewer.agencyId}

  return traveller.id === viewerId
}

const rowsInScope = (names: Array<string>) => {
  const viewerId = shownViewerId()

  return viewerId === null ? names.length === 0 : names.every((name) => maySee(viewerId, name))
}

/**
 * Every rendered booking row is one the viewer shown on the page may see.
 * Checked against the page's own switcher, not the URL: during a pending
 * code-split navigation the old page stays up while the URL has moved on.
 */
export const bookingRowsInScope = always(() => rowsInScope(screen.current.bookingTravellers))

/** Same for the travellers index. */
export const travellerRowsInScope = always(() => rowsInScope(screen.current.travellerNames))

/** When the page and the URL disagree about the viewer, the page catches up quickly. */
export const shownViewerFollowsUrl = always(
  now(() => shownViewerId() !== null && shownViewerId() !== screen.current.urlViewerId).implies(
    eventually(() => shownViewerId() === null || shownViewerId() === screen.current.urlViewerId).within(
      3,
      'seconds',
    ),
  ),
)
