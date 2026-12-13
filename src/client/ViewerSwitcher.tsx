import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Key } from 'react-aria-components'

/**
 * Who am I looking as.
 *
 * Held in the URL (`?viewer=`) rather than in React state or behind a login flow,
 * for one testing reason: an executable story can land directly on
 * `/bookings?viewer=agent-south` and assert tenant scope without driving an auth
 * journey it does not own. A real product reads identity from a verified session
 * — the switcher is demo scaffolding, and the server enforces scope itself
 * regardless of what the URL claims (src/server/api.ts).
 */

export const DEFAULT_VIEWER_ID = 'admin-root'

export const SELECTABLE_VIEWERS = [
  { id: 'admin-root', label: 'Admin (all agencies)' },
  { id: 'agent-north', label: 'Agent · agency-north' },
  { id: 'agent-south', label: 'Agent · agency-south' },
  { id: 'agent-empty', label: 'Agent · agency-empty' },
  { id: 'traveller-ada', label: 'Traveller · Ada Okonkwo' },
] as const

export function ViewerSwitcher() {
  // strict: false — used on bookings and travellers; both inherit `viewer` from root.
  const { viewer } = useSearch({ strict: false })
  const navigate = useNavigate()

  return (
    <div className="flex items-center gap-2 text-sm">
      <label htmlFor="viewer" className="text-muted-foreground">
        Viewing as
      </label>
      <Select
        selectedKey={viewer}
        onSelectionChange={(next: Key | null) =>
          navigate({
            // `to: '.'` — rendered on multiple routes, so search params are
            // loosely typed against the current route rather than all routes.
            to: '.',
            // Changing viewer changes which rows exist, so the query is dropped
            // with it — a filter over a different tenant's data is meaningless.
            // A cleared selection falls back to the default viewer.
            search: (prev) => ({
              ...prev,
              viewer: next == null ? DEFAULT_VIEWER_ID : String(next),
              q: '',
            }),
          })
        }
      >
        <SelectTrigger id="viewer" data-testid="viewer-switcher" className="h-8 w-64">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SELECTABLE_VIEWERS.map((option) => (
            <SelectItem key={option.id} id={option.id}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
