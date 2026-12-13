import { createFileRoute, Outlet } from '@tanstack/react-router'
import { z } from 'zod'

/**
 * Layout route for travellers — declares `q` once, inherited by children.
 * Same URL-state pattern as /bookings.
 */
const travellersSearchSchema = z.object({
  q: z.string().default('').catch(''),
})

export const Route = createFileRoute('/travellers')({
  validateSearch: travellersSearchSchema,
  component: Outlet,
})
