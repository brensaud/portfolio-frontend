/**
 * useAdminProjects — React Query hooks for admin project management.
 *
 * projectsKey()        → ['admin', 'projects']
 * projectsKey(params)  → ['admin', 'projects', params]
 */

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  adminArchiveProject,
  adminCreateProject,
  adminDeleteProject,
  adminFeatureProject,
  adminGetProject,
  adminGetProjects,
  adminPublishProject,
  adminReorderProjects,
  adminUnpublishProject,
  adminUpdateProject,
  type AdminProjectDetail,
  type AdminProjectsPage,
  type AdminProjectsQuery,
  type AdminProjectStatus,
  type ProjectCreatePayload,
  type ProjectReorderPayload,
  type ProjectUpdatePayload,
  AdminApiError,
  AdminNetworkError,
} from '@/lib/admin-api'

// ─── Key factory ──────────────────────────────────────────────────────────────

export function projectsKey(): readonly ['admin', 'projects']
export function projectsKey(
  params: Partial<AdminProjectsQuery>,
): readonly ['admin', 'projects', Partial<AdminProjectsQuery>]
export function projectsKey(params?: Partial<AdminProjectsQuery>) {
  return params !== undefined
    ? (['admin', 'projects', params] as const)
    : (['admin', 'projects'] as const)
}

// ─── Shared error toast ───────────────────────────────────────────────────────

function toastError(err: unknown, fallback: string) {
  if (err instanceof AdminApiError) toast.error(err.detail)
  else if (err instanceof AdminNetworkError) toast.error('Connection error. Try again.')
  else toast.error(fallback)
}

async function refreshProjects(qc: ReturnType<typeof useQueryClient>) {
  await Promise.all([
    qc.invalidateQueries({
      queryKey: projectsKey(),
      // Details use the mutation response and refresh on entry; do not replace an active form.
      predicate: (query) => typeof query.queryKey[2] !== 'string',
    }),
    qc.invalidateQueries({ queryKey: ['projects'] }),
  ])
}

// ─── List hook ────────────────────────────────────────────────────────────────

export interface UseAdminProjectsParams {
  page: number
  pageSize: number
  status: AdminProjectStatus | null
  search: string
  sort: 'display_order_asc' | 'created_at_desc' | 'created_at_asc'
}

export function useAdminProjects(params: UseAdminProjectsParams) {
  return useQuery<AdminProjectsPage>({
    queryKey: projectsKey(params),
    queryFn: () =>
      adminGetProjects({
        page: params.page,
        page_size: params.pageSize,
        status: params.status,
        ...(params.search ? { search: params.search } : {}),
        sort: params.sort,
      }),
    placeholderData: keepPreviousData,
  })
}

// ─── Detail hook ──────────────────────────────────────────────────────────────

export function useAdminProject(id: string | null) {
  return useQuery<AdminProjectDetail>({
    queryKey: ['admin', 'projects', id],
    queryFn: () => adminGetProject(id!),
    enabled: id !== null,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  })
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export function useCreateProject() {
  const qc = useQueryClient()
  return useMutation<AdminProjectDetail, unknown, ProjectCreatePayload>({
    mutationFn: adminCreateProject,
    onSuccess: async (created) => {
      qc.setQueryData(['admin', 'projects', created.id], created)
      await refreshProjects(qc)
      toast.success('Draft created.')
    },
    onError: (err) => toastError(err, 'Failed to create project.'),
  })
}

export function useUpdateProject() {
  const qc = useQueryClient()
  return useMutation<AdminProjectDetail, unknown, { id: string; payload: ProjectUpdatePayload }>({
    mutationFn: ({ id, payload }) => adminUpdateProject(id, payload),
    onSuccess: async (updated) => {
      qc.setQueryData(['admin', 'projects', updated.id], updated)
      await refreshProjects(qc)
      toast.success('Project saved.')
    },
    onError: (err) => toastError(err, 'Failed to save project.'),
  })
}

export function usePublishProject() {
  const qc = useQueryClient()
  return useMutation<AdminProjectDetail, unknown, string>({
    mutationFn: adminPublishProject,
    onSuccess: async (updated) => {
      qc.setQueryData(['admin', 'projects', updated.id], updated)
      await refreshProjects(qc)
      toast.success('Project published.')
    },
    onError: (err) => toastError(err, 'Failed to publish project.'),
  })
}

export function useUnpublishProject() {
  const qc = useQueryClient()
  return useMutation<AdminProjectDetail, unknown, string>({
    mutationFn: adminUnpublishProject,
    onSuccess: async (updated) => {
      qc.setQueryData(['admin', 'projects', updated.id], updated)
      await refreshProjects(qc)
      toast.success('Project moved to draft.')
    },
    onError: (err) => toastError(err, 'Failed to unpublish project.'),
  })
}

export function useArchiveProject() {
  const qc = useQueryClient()
  return useMutation<AdminProjectDetail, unknown, string>({
    mutationFn: adminArchiveProject,
    onSuccess: async (updated) => {
      qc.setQueryData(['admin', 'projects', updated.id], updated)
      await refreshProjects(qc)
      toast.success('Project archived.')
    },
    onError: (err) => toastError(err, 'Failed to archive project.'),
  })
}

export function useFeatureProject() {
  const qc = useQueryClient()
  return useMutation<AdminProjectDetail, unknown, string>({
    mutationFn: adminFeatureProject,
    onSuccess: async (updated) => {
      qc.setQueryData(['admin', 'projects', updated.id], updated)
      await refreshProjects(qc)
      toast.success(updated.is_featured ? 'Project featured.' : 'Project unfeatured.')
    },
    onError: (err) => toastError(err, 'Failed to update featured status.'),
  })
}

export function useDeleteProject() {
  const qc = useQueryClient()
  return useMutation<void, unknown, string>({
    mutationFn: adminDeleteProject,
    onSuccess: async (_, id) => {
      qc.removeQueries({ queryKey: ['admin', 'projects', id], exact: true })
      await refreshProjects(qc)
      toast.success('Project permanently deleted.')
    },
    onError: (err) => toastError(err, 'Failed to delete project.'),
  })
}

export function useReorderProjects() {
  const qc = useQueryClient()
  return useMutation<void, unknown, ProjectReorderPayload>({
    mutationFn: adminReorderProjects,
    onSuccess: async () => {
      await refreshProjects(qc)
    },
    onError: (err) => toastError(err, 'Failed to reorder projects.'),
  })
}
