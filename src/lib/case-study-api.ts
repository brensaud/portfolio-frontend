/**
 * Public case study API client.
 *
 * Fetches published case studies from GET /api/v1/projects/{slug}/case-study.
 * No authentication required — public endpoint.
 */

import { config } from '@/config'
import { type CaseStudy } from '@/data/case-studies'

const BASE = config.apiBase

// ─── API response type ────────────────────────────────────────────────────────

/**
 * Shape returned by the backend public case study endpoint.
 * The `content` field stores the full nested case study body —
 * the same shape as the CaseStudy TS interface minus slug/disclaimer.
 */
export interface CaseStudyPublicResponse {
  slug: string
  disclaimer: string | null
  status: string
  published_at: string | null
  content: Omit<CaseStudy, 'slug' | 'disclaimer'>
}

// ─── Transform helper ─────────────────────────────────────────────────────────

/**
 * Flatten the API response into a CaseStudy-shaped object
 * so existing case study components can consume it unchanged.
 */
export function toCaseStudy(response: CaseStudyPublicResponse): CaseStudy {
  return {
    slug: response.slug,
    ...(response.disclaimer !== null ? { disclaimer: response.disclaimer } : {}),
    ...(response.content as Omit<CaseStudy, 'slug' | 'disclaimer'>),
  }
}

// ─── Fetch function ───────────────────────────────────────────────────────────

export async function getCaseStudy(slug: string): Promise<CaseStudyPublicResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${encodeURIComponent(slug)}/case-study`)
  if (!res.ok) {
    const error = new Error(`Case study not found: ${slug}`)
    ;(error as Error & { status?: number }).status = res.status
    throw error
  }
  return res.json() as Promise<CaseStudyPublicResponse>
}
