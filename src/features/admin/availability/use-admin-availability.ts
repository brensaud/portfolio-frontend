/**
 * useAdminAvailability — React Query hooks for admin availability management.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  adminGetAvailability,
  adminUpdateAvailability,
  type AdminAvailabilityOut,
  type AvailabilityUpdatePayload,
  AdminApiError,
  AdminNetworkError,
} from '@/lib/admin-api'

export function adminAvailabilityKey() {
  return ['admin', 'availability'] as const
}

function toastError(err: unknown, fallback: string) {
  if (err instanceof AdminApiError) toast.error(err.detail)
  else if (err instanceof AdminNetworkError) toast.error('Connection error. Try again.')
  else toast.error(fallback)
}

export function useAdminAvailability() {
  return useQuery<AdminAvailabilityOut>({
    queryKey: adminAvailabilityKey(),
    queryFn: adminGetAvailability,
    staleTime: 30_000,
  })
}

export function useUpdateAvailability() {
  const qc = useQueryClient()
  return useMutation<AdminAvailabilityOut, unknown, AvailabilityUpdatePayload>({
    mutationFn: adminUpdateAvailability,
    onSuccess: (updated) => {
      qc.setQueryData(adminAvailabilityKey(), updated)
      toast.success('Availability updated.')
    },
    onError: (err) => toastError(err, 'Failed to update availability.'),
  })
}
