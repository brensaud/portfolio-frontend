/**
 * Public projects + availability API client.
 *
 * Fetches published projects from GET /api/v1/projects
 * and availability from GET /api/v1/availability.
 * No authentication required — public endpoints.
 *
 * Base URL: config.apiBase → VITE_API_BASE_URL → http://localhost:8000
 */

import { config } from '@/config'

const BASE = config.apiBase

// ─── Types ────────────────────────────────────────────────────────────────────

export type ProjectStatus = 'draft' | 'published' | 'archived'
export type AvailabilityStatus = 'available' | 'limited' | 'unavailable'

export interface ProjectLink {
  label: string
  href: string
  type: 'github' | 'demo' | 'case-study' | 'article' | string
}

export interface ProjectListItem {
  id: string
  slug: string
  title: string
  subtitle: string | null
  description: string
  category: string
  status: ProjectStatus
  tech_stack: string[]
  is_featured: boolean
  display_order: number
  links: ProjectLink[]
  thumbnail_url: string | null
  created_at: string
  updated_at: string
}

export interface ProjectDetail extends ProjectListItem {}

export interface ProjectsPage {
  items: ProjectListItem[]
  total: number
  page: number
  page_size: number
  pages: number
}

export interface ProjectsQuery {
  page?: number
  page_size?: number
  category?: string
  featured?: boolean
}

export interface AvailabilityPublic {
  status: AvailabilityStatus
  available_from: string | null
  message: string | null
  notice_period_weeks: number | null
}

// ─── Error classes ────────────────────────────────────────────────────────────

export class ProjectApiError extends Error {
  readonly status: number
  constructor(status: number, detail: string) {
    super(detail)
    this.name = 'ProjectApiError'
    this.status = status
  }
}

export class ProjectNetworkError extends Error {
  constructor(cause?: unknown) {
    super('Unable to reach the server. Check your connection.')
    this.name = 'ProjectNetworkError'
    if (cause instanceof Error) this.cause = cause
  }
}

// ─── Internal fetch helper ────────────────────────────────────────────────────

async function apiFetch(path: string): Promise<Response> {
  let response: Response
  try {
    response = await fetch(`${BASE}${path}`, {
      headers: { Accept: 'application/json' },
    })
  } catch (err) {
    throw new ProjectNetworkError(err)
  }

  if (!response.ok) {
    let detail = 'An unexpected error occurred.'
    try {
      const body = (await response.json()) as { detail?: string }
      if (typeof body.detail === 'string') detail = body.detail
    } catch {
      /* non-JSON body */
    }
    throw new ProjectApiError(response.status, detail)
  }

  return response
}

// ─── Public endpoints ─────────────────────────────────────────────────────────

/** GET /api/v1/projects — published projects ordered by display_order. */
export async function getProjects(query: ProjectsQuery = {}): Promise<ProjectsPage> {
  const params = new URLSearchParams()
  if (query.page != null) params.set('page', String(query.page))
  if (query.page_size != null) params.set('page_size', String(query.page_size))
  if (query.category) params.set('category', query.category)
  if (query.featured != null) params.set('featured', String(query.featured))

  const qs = params.toString()
  const res = await apiFetch(`/api/v1/projects${qs ? `?${qs}` : ''}`)
  return res.json() as Promise<ProjectsPage>
}

/** GET /api/v1/projects/{slug} — returns ProjectApiError(404) if not found/unpublished. */
export async function getProject(slug: string): Promise<ProjectDetail> {
  const res = await apiFetch(`/api/v1/projects/${slug}`)
  return res.json() as Promise<ProjectDetail>
}

/** GET /api/v1/availability */
export async function getAvailability(): Promise<AvailabilityPublic> {
  const res = await apiFetch('/api/v1/availability')
  return res.json() as Promise<AvailabilityPublic>
}
