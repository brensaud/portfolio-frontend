import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  adminListCaseStudies,
  adminGetCaseStudy,
  adminCreateCaseStudy,
  adminUpdateCaseStudy,
  adminPublishCaseStudy,
  adminUnpublishCaseStudy,
  adminDeleteCaseStudy,
  type AdminCaseStudyOut,
  type CaseStudyCreatePayload,
  type CaseStudyUpdatePayload,
} from '@/lib/admin-api'

function toastError(err: unknown, fallback: string) {
  toast.error(err instanceof Error ? err.message : fallback)
}

const listKey = () => ['admin', 'case-studies'] as const
const itemKey = (id: string) => ['admin', 'case-studies', id] as const

// ── List ──────────────────────────────────────────────────────────────────────

export function useAdminCaseStudies() {
  return useQuery<AdminCaseStudyOut[]>({
    queryKey: listKey(),
    queryFn: adminListCaseStudies,
    staleTime: 60_000,
  })
}

// ── Single ────────────────────────────────────────────────────────────────────

export function useAdminCaseStudy(id: string) {
  return useQuery<AdminCaseStudyOut>({
    queryKey: itemKey(id),
    queryFn: () => adminGetCaseStudy(id),
    staleTime: 60_000,
  })
}

// ── Create ────────────────────────────────────────────────────────────────────

export function useCreateCaseStudy() {
  const qc = useQueryClient()
  return useMutation<AdminCaseStudyOut, unknown, CaseStudyCreatePayload>({
    mutationFn: adminCreateCaseStudy,
    onSuccess: () => {
      toast.success('Case study created')
      void qc.invalidateQueries({ queryKey: listKey() })
    },
    onError: (err) => toastError(err, 'Failed to create case study'),
  })
}

// ── Update ────────────────────────────────────────────────────────────────────

export function useUpdateCaseStudy(id: string) {
  const qc = useQueryClient()
  return useMutation<AdminCaseStudyOut, unknown, CaseStudyUpdatePayload>({
    mutationFn: (payload) => adminUpdateCaseStudy(id, payload),
    onSuccess: (data) => {
      toast.success('Case study saved')
      void qc.invalidateQueries({ queryKey: listKey() })
      qc.setQueryData(itemKey(id), data)
    },
    onError: (err) => toastError(err, 'Failed to save case study'),
  })
}

// ── Publish / Unpublish ───────────────────────────────────────────────────────

export function usePublishCaseStudy() {
  const qc = useQueryClient()
  return useMutation<AdminCaseStudyOut, unknown, string>({
    mutationFn: adminPublishCaseStudy,
    onSuccess: (data) => {
      toast.success('Case study published')
      void qc.invalidateQueries({ queryKey: listKey() })
      qc.setQueryData(itemKey(data.id), data)
    },
    onError: (err) => toastError(err, 'Failed to publish'),
  })
}

export function useUnpublishCaseStudy() {
  const qc = useQueryClient()
  return useMutation<AdminCaseStudyOut, unknown, string>({
    mutationFn: adminUnpublishCaseStudy,
    onSuccess: (data) => {
      toast.success('Case study unpublished')
      void qc.invalidateQueries({ queryKey: listKey() })
      qc.setQueryData(itemKey(data.id), data)
    },
    onError: (err) => toastError(err, 'Failed to unpublish'),
  })
}

// ── Delete ────────────────────────────────────────────────────────────────────

export function useDeleteCaseStudy() {
  const qc = useQueryClient()
  return useMutation<void, unknown, string>({
    mutationFn: adminDeleteCaseStudy,
    onSuccess: () => {
      toast.success('Case study deleted')
      void qc.invalidateQueries({ queryKey: listKey() })
    },
    onError: (err) => toastError(err, 'Failed to delete case study'),
  })
}
