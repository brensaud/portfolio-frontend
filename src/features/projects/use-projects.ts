/**
 * useProjects / useProject — public React Query hooks for the /work section.
 *
 * projectsKey()        → ['projects']
 * projectsKey(params)  → ['projects', params]
 * projectDetailKey(slug) → ['projects', 'detail', slug]
 */

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  getProject,
  getProjects,
  type ProjectDetail,
  type ProjectsPage,
  type ProjectsQuery,
} from '@/lib/projects-api'

// ─── Key factory ──────────────────────────────────────────────────────────────

export function projectsKey(): readonly ['projects']
export function projectsKey(params: ProjectsQuery): readonly ['projects', ProjectsQuery]
export function projectsKey(params?: ProjectsQuery) {
  return params !== undefined
    ? (['projects', params] as const)
    : (['projects'] as const)
}

export function projectDetailKey(slug: string) {
  return ['projects', 'detail', slug] as const
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useProjects(params: ProjectsQuery = {}) {
  return useQuery<ProjectsPage>({
    queryKey: projectsKey(params),
    queryFn: () => getProjects(params),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })
}

export function useProject(slug: string | undefined) {
  return useQuery<ProjectDetail>({
    queryKey: projectDetailKey(slug ?? ''),
    queryFn: () => getProject(slug!),
    enabled: Boolean(slug),
    staleTime: 60_000,
    retry: false,
  })
}
