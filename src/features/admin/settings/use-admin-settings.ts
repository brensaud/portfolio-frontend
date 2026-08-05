import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  adminChangePassword,
  adminGetProfile,
  adminUpdateProfile,
  type AdminProfileOut,
  type PasswordChangePayload,
  type ProfileUpdatePayload,
} from '@/lib/admin-api'

function toastError(err: unknown, fallback: string) {
  const msg = err instanceof Error ? err.message : fallback
  toast.error(msg)
}

const profileKey = () => ['admin', 'settings', 'profile'] as const

export function useAdminProfile() {
  return useQuery<AdminProfileOut>({
    queryKey: profileKey(),
    queryFn: adminGetProfile,
    staleTime: 60_000,
  })
}

export function useUpdateProfile() {
  const qc = useQueryClient()
  return useMutation<AdminProfileOut, unknown, ProfileUpdatePayload>({
    mutationFn: adminUpdateProfile,
    onSuccess: (updated) => {
      qc.setQueryData(profileKey(), updated)
      toast.success('Profile saved.')
    },
    onError: (err) => toastError(err, 'Failed to save profile.'),
  })
}

export function useChangePassword() {
  return useMutation<void, unknown, PasswordChangePayload>({
    mutationFn: adminChangePassword,
    onSuccess: () => toast.success('Password changed. All sessions revoked.'),
    onError: (err) => toastError(err, 'Failed to change password.'),
  })
}
