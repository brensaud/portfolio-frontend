/**
 * Public resume API client.
 *
 * Fetches the full structured resume from GET /api/v1/resume.
 * No authentication required.
 */

import { config } from '@/config'

const BASE = config.apiBase

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ResumeProfilePublic {
  headline: string
  summary_paragraphs: string[]
  pdf_url: string | null
  updated_at: string
}

export interface ResumeExperiencePublic {
  id: string
  role: string
  context: string
  period: string
  highlights: string[]
  sort_order: number
}

export interface ResumeSkillGroupPublic {
  id: string
  group_name: string
  skills: string[]
  sort_order: number
}

export interface ResumeEducationPublic {
  id: string
  institution: string
  degree: string
  status: string
  notes: string | null
  sort_order: number
}

export interface ResumeCertificationPublic {
  id: string
  title: string
  provider: string
  status: string
  sort_order: number
}

export interface ResumePublic {
  profile: ResumeProfilePublic
  experience: ResumeExperiencePublic[]
  skill_groups: ResumeSkillGroupPublic[]
  education: ResumeEducationPublic[]
  certifications: ResumeCertificationPublic[]
}

// ─── API function ─────────────────────────────────────────────────────────────

export async function getResume(): Promise<ResumePublic> {
  const res = await fetch(`${BASE}/api/v1/resume`, {
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) throw new Error(`Failed to load resume: ${res.status}`)
  return res.json() as Promise<ResumePublic>
}
