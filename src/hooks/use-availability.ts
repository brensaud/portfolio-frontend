/**
 * useAvailability — public React Query hook for the availability banner.
 *
 * Cached for 5 minutes — availability changes infrequently.
 */

import { useQuery } from '@tanstack/react-query'
import { getAvailability, type AvailabilityPublic } from '@/lib/projects-api'

export function availabilityKey() {
  return ['availability'] as const
}

export function useAvailability() {
  return useQuery<AvailabilityPublic>({
    queryKey: availabilityKey(),
    queryFn: getAvailability,
    staleTime: 5 * 60_000,
    retry: false,
  })
}
