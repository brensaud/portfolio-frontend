/**
 * useCaseStudy — public React Query hook for the case study page.
 *
 * Returns null on 404 (no case study for this project slug).
 * Cached for 10 minutes.
 */

import { useQuery } from '@tanstack/react-query'
import {
  getCaseStudy,
  type CaseStudyPublicResponse,
} from '@/lib/case-study-api'

export function caseStudyKey(slug: string) {
  return ['case-study', slug] as const
}

export function useCaseStudy(slug: string) {
  return useQuery<CaseStudyPublicResponse | null>({
    queryKey: caseStudyKey(slug),
    queryFn: async () => {
      try {
        return await getCaseStudy(slug)
      } catch (err) {
        const status = (err as Error & { status?: number }).status
        if (status === 404) return null
        throw err
      }
    },
    staleTime: 10 * 60_000,
    retry: false,
  })
}
