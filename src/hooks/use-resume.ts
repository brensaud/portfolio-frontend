/**
 * useResume — public React Query hook for the resume page.
 *
 * Cached for 10 minutes — resume content changes rarely outside of admin edits.
 */

import { useQuery } from '@tanstack/react-query'
import { getResume, type ResumePublic } from '@/lib/resume-api'

export function resumeKey() {
  return ['resume'] as const
}

export function useResume() {
  return useQuery<ResumePublic>({
    queryKey: resumeKey(),
    queryFn: getResume,
    staleTime: 10 * 60_000,
    retry: false,
  })
}
