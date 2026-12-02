import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  changeResumeVersion,
  getResumeVersions,
  uploadResumeVersion,
  type ResumeAction,
} from '@/lib/admin-resume-api'

type ResumeMutation =
  { action: 'upload'; file: File; label: string } | { action: ResumeAction; id: string }

export function useResumeVersions() {
  return useQuery({
    queryKey: ['admin', 'resume', 'versions'],
    queryFn: getResumeVersions,
    retry: false,
    staleTime: 0,
  })
}

export function useResumeVersionMutation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (mutation: ResumeMutation) => {
      if (mutation.action === 'upload') await uploadResumeVersion(mutation.file, mutation.label)
      else await changeResumeVersion(mutation.id, mutation.action)
    },
    onSuccess: (_data, mutation) => {
      toast.success(
        mutation.action === 'upload'
          ? 'Resume uploaded. Activate it when ready.'
          : 'Resume updated.',
      )
    },
    onSettled: async () => {
      // Refresh after conflicts too: another admin tab may have switched the active version.
      await Promise.all([
        client.invalidateQueries({ queryKey: ['admin', 'resume'] }),
        client.invalidateQueries({ queryKey: ['resume'] }),
      ])
    },
  })
}
