import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  adminGetResume,
  adminUpdateResumeProfile,
  adminCreateExperience,
  adminUpdateExperience,
  adminDeleteExperience,
  adminCreateSkillGroup,
  adminUpdateSkillGroup,
  adminDeleteSkillGroup,
  adminCreateEducation,
  adminUpdateEducation,
  adminDeleteEducation,
  adminCreateCertification,
  adminUpdateCertification,
  adminDeleteCertification,
  type AdminResumeOut,
  type AdminResumeProfileOut,
  type AdminResumeExperienceOut,
  type AdminResumeSkillGroupOut,
  type AdminResumeEducationOut,
  type AdminResumeCertificationOut,
  type ResumeProfileUpdatePayload,
  type ResumeExperiencePayload,
  type ResumeSkillGroupPayload,
  type ResumeEducationPayload,
  type ResumeCertificationPayload,
} from '@/lib/admin-api'

function toastError(err: unknown, fallback: string) {
  toast.error(err instanceof Error ? err.message : fallback)
}

const resumeKey = () => ['admin', 'resume'] as const

export function useAdminResume() {
  return useQuery<AdminResumeOut>({
    queryKey: resumeKey(),
    queryFn: adminGetResume,
    staleTime: 60_000,
  })
}

// ── Profile ───────────────────────────────────────────────────────────────────

export function useUpdateResumeProfile() {
  const qc = useQueryClient()
  return useMutation<AdminResumeProfileOut, unknown, ResumeProfileUpdatePayload>({
    mutationFn: adminUpdateResumeProfile,
    onSuccess: (updated) => {
      qc.setQueryData<AdminResumeOut>(resumeKey(), (prev) =>
        prev ? { ...prev, profile: updated } : undefined,
      )
      toast.success('Profile updated.')
    },
    onError: (err) => toastError(err, 'Failed to update profile.'),
  })
}

// ── Experience ────────────────────────────────────────────────────────────────

export function useCreateExperience() {
  const qc = useQueryClient()
  return useMutation<AdminResumeExperienceOut, unknown, ResumeExperiencePayload>({
    mutationFn: adminCreateExperience,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: resumeKey() })
      toast.success('Experience entry added.')
    },
    onError: (err) => toastError(err, 'Failed to add experience.'),
  })
}

export function useUpdateExperience() {
  const qc = useQueryClient()
  return useMutation<
    AdminResumeExperienceOut,
    unknown,
    { id: string; payload: ResumeExperiencePayload }
  >({
    mutationFn: ({ id, payload }) => adminUpdateExperience(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: resumeKey() })
      toast.success('Experience entry updated.')
    },
    onError: (err) => toastError(err, 'Failed to update experience.'),
  })
}

export function useDeleteExperience() {
  const qc = useQueryClient()
  return useMutation<void, unknown, string>({
    mutationFn: adminDeleteExperience,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: resumeKey() })
      toast.success('Experience entry deleted.')
    },
    onError: (err) => toastError(err, 'Failed to delete experience.'),
  })
}

// ── Skill groups ──────────────────────────────────────────────────────────────

export function useCreateSkillGroup() {
  const qc = useQueryClient()
  return useMutation<AdminResumeSkillGroupOut, unknown, ResumeSkillGroupPayload>({
    mutationFn: adminCreateSkillGroup,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: resumeKey() })
      toast.success('Skill group added.')
    },
    onError: (err) => toastError(err, 'Failed to add skill group.'),
  })
}

export function useUpdateSkillGroup() {
  const qc = useQueryClient()
  return useMutation<
    AdminResumeSkillGroupOut,
    unknown,
    { id: string; payload: ResumeSkillGroupPayload }
  >({
    mutationFn: ({ id, payload }) => adminUpdateSkillGroup(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: resumeKey() })
      toast.success('Skill group updated.')
    },
    onError: (err) => toastError(err, 'Failed to update skill group.'),
  })
}

export function useDeleteSkillGroup() {
  const qc = useQueryClient()
  return useMutation<void, unknown, string>({
    mutationFn: adminDeleteSkillGroup,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: resumeKey() })
      toast.success('Skill group deleted.')
    },
    onError: (err) => toastError(err, 'Failed to delete skill group.'),
  })
}

// ── Education ─────────────────────────────────────────────────────────────────

export function useCreateEducation() {
  const qc = useQueryClient()
  return useMutation<AdminResumeEducationOut, unknown, ResumeEducationPayload>({
    mutationFn: adminCreateEducation,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: resumeKey() })
      toast.success('Education entry added.')
    },
    onError: (err) => toastError(err, 'Failed to add education.'),
  })
}

export function useUpdateEducation() {
  const qc = useQueryClient()
  return useMutation<
    AdminResumeEducationOut,
    unknown,
    { id: string; payload: ResumeEducationPayload }
  >({
    mutationFn: ({ id, payload }) => adminUpdateEducation(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: resumeKey() })
      toast.success('Education entry updated.')
    },
    onError: (err) => toastError(err, 'Failed to update education.'),
  })
}

export function useDeleteEducation() {
  const qc = useQueryClient()
  return useMutation<void, unknown, string>({
    mutationFn: adminDeleteEducation,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: resumeKey() })
      toast.success('Education entry deleted.')
    },
    onError: (err) => toastError(err, 'Failed to delete education.'),
  })
}

// ── Certifications ────────────────────────────────────────────────────────────

export function useCreateCertification() {
  const qc = useQueryClient()
  return useMutation<AdminResumeCertificationOut, unknown, ResumeCertificationPayload>({
    mutationFn: adminCreateCertification,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: resumeKey() })
      toast.success('Certification added.')
    },
    onError: (err) => toastError(err, 'Failed to add certification.'),
  })
}

export function useUpdateCertification() {
  const qc = useQueryClient()
  return useMutation<
    AdminResumeCertificationOut,
    unknown,
    { id: string; payload: ResumeCertificationPayload }
  >({
    mutationFn: ({ id, payload }) => adminUpdateCertification(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: resumeKey() })
      toast.success('Certification updated.')
    },
    onError: (err) => toastError(err, 'Failed to update certification.'),
  })
}

export function useDeleteCertification() {
  const qc = useQueryClient()
  return useMutation<void, unknown, string>({
    mutationFn: adminDeleteCertification,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: resumeKey() })
      toast.success('Certification deleted.')
    },
    onError: (err) => toastError(err, 'Failed to delete certification.'),
  })
}
