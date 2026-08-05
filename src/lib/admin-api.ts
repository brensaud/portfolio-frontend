/**
 * Admin API HTTP client.
 *
 * All requests use `credentials: 'include'` so the browser sends the
 * HTTPOnly access_token and refresh_token cookies automatically.
 *
 * NO token is ever read from JavaScript — the cookies are invisible to JS
 * by design (HttpOnly flag).  This module only inspects response status and
 * JSON body.
 *
 * Base URL: config.adminApiBase → VITE_ADMIN_API_BASE_URL (falls back to
 * VITE_API_BASE_URL, falls back to http://localhost:8000).
 *
 * Error model:
 *   AdminApiError  — non-2xx response with a JSON body
 *   AdminNetworkError — fetch() itself threw (offline, CORS failure, etc.)
 */

import { config } from '@/config'

const BASE = config.adminApiBase

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AdminInfo {
  email: string
  expires_at: string // ISO 8601
}

export interface LoginPayload {
  email: string
  password: string
}

// ─── Error classes ────────────────────────────────────────────────────────────

export class AdminApiError extends Error {
  readonly status: number
  readonly detail: string
  /** Seconds to wait before retrying — present on 429 responses. */
  readonly retryAfter: number | null

  constructor(status: number, detail: string, retryAfter: number | null = null) {
    super(detail)
    this.name = 'AdminApiError'
    this.status = status
    this.detail = detail
    this.retryAfter = retryAfter
  }
}

export class AdminNetworkError extends Error {
  constructor(cause?: unknown) {
    super('Unable to reach the server. Check your connection and try again.')
    this.name = 'AdminNetworkError'
    if (cause instanceof Error) this.cause = cause
  }
}

// ─── Internal fetch wrapper ───────────────────────────────────────────────────

async function adminFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  let response: Response
  try {
    response = await fetch(`${BASE}${path}`, {
      ...init,
      credentials: 'include',         // send HTTPOnly auth cookies
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...(init.headers ?? {}),
      },
    })
  } catch (err) {
    throw new AdminNetworkError(err)
  }

  if (!response.ok) {
    const retryAfter = response.headers.get('Retry-After')
    let detail = 'An unexpected error occurred.'
    try {
      const body = await response.json() as { detail?: string }
      if (typeof body.detail === 'string') detail = body.detail
    } catch {
      // body was not JSON — keep the default message
    }
    throw new AdminApiError(response.status, detail, retryAfter ? Number(retryAfter) : null)
  }

  return response
}

// ─── Auth endpoints ───────────────────────────────────────────────────────────

/**
 * POST /admin/api/auth/login
 *
 * On success, the server sets access_token and refresh_token HTTPOnly cookies.
 * Returns the admin email and token expiry — safe to store in React state.
 */
export async function adminLogin(payload: LoginPayload): Promise<AdminInfo> {
  const res = await adminFetch('/admin/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return res.json() as Promise<AdminInfo>
}

/**
 * POST /admin/api/auth/logout
 *
 * Revokes the current session and clears auth cookies server-side.
 * Returns nothing on success (204).
 */
export async function adminLogout(): Promise<void> {
  await adminFetch('/admin/api/auth/logout', { method: 'POST' })
}

/**
 * GET /admin/api/auth/me
 *
 * Validates the access_token cookie and returns the current admin identity.
 * Returns null (instead of throwing) on 401 so callers can treat it as
 * "not authenticated" without needing try/catch.
 */
export async function adminMe(): Promise<AdminInfo | null> {
  try {
    const res = await adminFetch('/admin/api/auth/me')
    return res.json() as Promise<AdminInfo>
  } catch (err) {
    if (err instanceof AdminApiError && err.status === 401) return null
    throw err
  }
}

/**
 * POST /admin/api/auth/refresh
 *
 * Exchanges the refresh_token cookie for a new access_token + refresh_token pair.
 * Returns the new expiry.  Returns null on 401 (session truly expired).
 */
export async function adminRefresh(): Promise<Pick<AdminInfo, 'expires_at'> | null> {
  try {
    const res = await adminFetch('/admin/api/auth/refresh', { method: 'POST' })
    return res.json() as Promise<Pick<AdminInfo, 'expires_at'>>
  } catch (err) {
    if (err instanceof AdminApiError && err.status === 401) return null
    throw err
  }
}

// ─── Contact messages ─────────────────────────────────────────────────────────

export type ContactMessageStatus = 'unread' | 'read' | 'archived'

export type ContactMessageSort = 'created_at_desc' | 'created_at_asc'

/** Compact shape returned by the list endpoint (no message body). */
export interface AdminContactMessageSummary {
  id: string
  name: string
  email: string
  subject: string
  status: ContactMessageStatus
  created_at: string // ISO 8601
  updated_at: string // ISO 8601
}

/** Full shape returned by the detail and mutation endpoints. */
export interface AdminContactMessageDetail extends AdminContactMessageSummary {
  message: string
  ip_address: string | null
  user_agent: string | null
}

/** Pagination envelope from GET /admin/api/contact-messages. */
export interface ContactMessagesPage {
  items: AdminContactMessageSummary[]
  total: number
  page: number
  page_size: number
  pages: number
}

export interface ContactMessagesQuery {
  page?: number
  page_size?: number
  status?: ContactMessageStatus | null
  search?: string
  sort?: ContactMessageSort
}

/**
 * GET /admin/api/contact-messages
 *
 * Returns a paginated, filtered list of contact messages.
 */
export async function adminGetContactMessages(
  query: ContactMessagesQuery = {},
): Promise<ContactMessagesPage> {
  const params = new URLSearchParams()
  if (query.page != null) params.set('page', String(query.page))
  if (query.page_size != null) params.set('page_size', String(query.page_size))
  if (query.status) params.set('status', query.status)
  if (query.search?.trim()) params.set('search', query.search.trim())
  if (query.sort) params.set('sort', query.sort)

  const qs = params.toString()
  const res = await adminFetch(`/admin/api/contact-messages${qs ? `?${qs}` : ''}`)
  return res.json() as Promise<ContactMessagesPage>
}

/**
 * GET /admin/api/contact-messages/{id}
 *
 * Fetches a single message.  Side-effect: auto-marks unread → read.
 */
export async function adminGetContactMessage(
  id: string,
): Promise<AdminContactMessageDetail> {
  const res = await adminFetch(`/admin/api/contact-messages/${id}`)
  return res.json() as Promise<AdminContactMessageDetail>
}

/**
 * PATCH /admin/api/contact-messages/{id}/read
 */
export async function adminMarkRead(id: string): Promise<AdminContactMessageDetail> {
  const res = await adminFetch(`/admin/api/contact-messages/${id}/read`, {
    method: 'PATCH',
  })
  return res.json() as Promise<AdminContactMessageDetail>
}

/**
 * PATCH /admin/api/contact-messages/{id}/unread
 */
export async function adminMarkUnread(id: string): Promise<AdminContactMessageDetail> {
  const res = await adminFetch(`/admin/api/contact-messages/${id}/unread`, {
    method: 'PATCH',
  })
  return res.json() as Promise<AdminContactMessageDetail>
}

/**
 * PATCH /admin/api/contact-messages/{id}/archive
 */
export async function adminArchiveMessage(id: string): Promise<AdminContactMessageDetail> {
  const res = await adminFetch(`/admin/api/contact-messages/${id}/archive`, {
    method: 'PATCH',
  })
  return res.json() as Promise<AdminContactMessageDetail>
}

/**
 * DELETE /admin/api/contact-messages/{id}
 *
 * Permanently deletes a message.  Returns nothing on success (204).
 */
export async function adminDeleteMessage(id: string): Promise<void> {
  await adminFetch(`/admin/api/contact-messages/${id}`, { method: 'DELETE' })
}

// ─── Articles ─────────────────────────────────────────────────────────────────

export type AdminArticleStatus = 'draft' | 'published' | 'archived'
export type AdminArticleSort = 'created_at_desc' | 'created_at_asc' | 'published_at_desc'

/** Compact shape returned by the admin list — no body. */
export interface AdminArticleSummary {
  id: string
  slug: string
  title: string
  summary: string
  category: string
  status: AdminArticleStatus
  tags: string[]
  reading_time_minutes: number | null
  featured: boolean
  published_at: string | null
  created_at: string
  updated_at: string
}

/** Full shape returned by the editor and mutation endpoints. */
export interface AdminArticleDetail extends AdminArticleSummary {
  body: string | null
}

export interface AdminArticlesPage {
  items: AdminArticleSummary[]
  total: number
  page: number
  page_size: number
  pages: number
}

export interface AdminArticlesQuery {
  page?: number
  page_size?: number
  status?: AdminArticleStatus | null
  search?: string
  sort?: AdminArticleSort
}

export interface ArticleCreatePayload {
  title: string
  summary: string
  body?: string | null
  category: string
  tags?: string[]
  featured?: boolean
}

export interface ArticleUpdatePayload {
  title?: string
  summary?: string
  body?: string | null
  category?: string
  tags?: string[]
  featured?: boolean
}

/** GET /admin/api/articles */
export async function adminGetArticles(
  query: AdminArticlesQuery = {},
): Promise<AdminArticlesPage> {
  const params = new URLSearchParams()
  if (query.page != null) params.set('page', String(query.page))
  if (query.page_size != null) params.set('page_size', String(query.page_size))
  if (query.status) params.set('status', query.status)
  if (query.search?.trim()) params.set('search', query.search.trim())
  if (query.sort) params.set('sort', query.sort)

  const qs = params.toString()
  const res = await adminFetch(`/admin/api/articles${qs ? `?${qs}` : ''}`)
  return res.json() as Promise<AdminArticlesPage>
}

/** GET /admin/api/articles/{id} */
export async function adminGetArticle(id: string): Promise<AdminArticleDetail> {
  const res = await adminFetch(`/admin/api/articles/${id}`)
  return res.json() as Promise<AdminArticleDetail>
}

/** POST /admin/api/articles */
export async function adminCreateArticle(
  payload: ArticleCreatePayload,
): Promise<AdminArticleDetail> {
  const res = await adminFetch('/admin/api/articles', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return res.json() as Promise<AdminArticleDetail>
}

/** PUT /admin/api/articles/{id} */
export async function adminUpdateArticle(
  id: string,
  payload: ArticleUpdatePayload,
): Promise<AdminArticleDetail> {
  const res = await adminFetch(`/admin/api/articles/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
  return res.json() as Promise<AdminArticleDetail>
}

/** PATCH /admin/api/articles/{id}/publish */
export async function adminPublishArticle(id: string): Promise<AdminArticleDetail> {
  const res = await adminFetch(`/admin/api/articles/${id}/publish`, { method: 'PATCH' })
  return res.json() as Promise<AdminArticleDetail>
}

/** PATCH /admin/api/articles/{id}/unpublish */
export async function adminUnpublishArticle(id: string): Promise<AdminArticleDetail> {
  const res = await adminFetch(`/admin/api/articles/${id}/unpublish`, { method: 'PATCH' })
  return res.json() as Promise<AdminArticleDetail>
}

/** PATCH /admin/api/articles/{id}/archive */
export async function adminArchiveArticle(id: string): Promise<AdminArticleDetail> {
  const res = await adminFetch(`/admin/api/articles/${id}/archive`, { method: 'PATCH' })
  return res.json() as Promise<AdminArticleDetail>
}

/** DELETE /admin/api/articles/{id} */
export async function adminDeleteArticle(id: string): Promise<void> {
  await adminFetch(`/admin/api/articles/${id}`, { method: 'DELETE' })
}

// ─── Projects ─────────────────────────────────────────────────────────────────

export type AdminProjectStatus = 'draft' | 'published' | 'archived'
export type AdminProjectSort = 'display_order_asc' | 'created_at_desc' | 'created_at_asc'

export interface AdminProjectLink {
  label: string
  href: string
  type: string
}

export interface AdminProjectSummary {
  id: string
  slug: string
  title: string
  subtitle: string | null
  category: string
  status: AdminProjectStatus
  is_featured: boolean
  display_order: number
  thumbnail_url: string | null
  created_at: string
  updated_at: string
}

export interface AdminProjectDetail extends AdminProjectSummary {
  description: string
  tech_stack: string[]
  links: AdminProjectLink[]
}

export interface AdminProjectsPage {
  items: AdminProjectSummary[]
  total: number
  page: number
  page_size: number
  pages: number
}

export interface AdminProjectsQuery {
  page?: number
  page_size?: number
  status?: AdminProjectStatus | null
  search?: string
  sort?: AdminProjectSort
}

export interface ProjectCreatePayload {
  title: string
  description: string
  category: string
  subtitle?: string | null
  tech_stack?: string[]
  is_featured?: boolean
  display_order?: number
  links?: AdminProjectLink[]
  thumbnail_url?: string | null
}

export interface ProjectUpdatePayload {
  title?: string
  subtitle?: string | null
  description?: string
  category?: string
  tech_stack?: string[]
  is_featured?: boolean
  display_order?: number
  links?: AdminProjectLink[]
  thumbnail_url?: string | null
  clear_thumbnail?: boolean
}

export interface ProjectReorderPayload {
  items: Array<{ id: string; display_order: number }>
}

/** GET /admin/api/projects */
export async function adminGetProjects(
  query: AdminProjectsQuery = {},
): Promise<AdminProjectsPage> {
  const params = new URLSearchParams()
  if (query.page != null) params.set('page', String(query.page))
  if (query.page_size != null) params.set('page_size', String(query.page_size))
  if (query.status) params.set('status', query.status)
  if (query.search?.trim()) params.set('search', query.search.trim())
  if (query.sort) params.set('sort', query.sort)

  const qs = params.toString()
  const res = await adminFetch(`/admin/api/projects${qs ? `?${qs}` : ''}`)
  return res.json() as Promise<AdminProjectsPage>
}

/** GET /admin/api/projects/{id} */
export async function adminGetProject(id: string): Promise<AdminProjectDetail> {
  const res = await adminFetch(`/admin/api/projects/${id}`)
  return res.json() as Promise<AdminProjectDetail>
}

/** POST /admin/api/projects */
export async function adminCreateProject(
  payload: ProjectCreatePayload,
): Promise<AdminProjectDetail> {
  const res = await adminFetch('/admin/api/projects', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return res.json() as Promise<AdminProjectDetail>
}

/** PUT /admin/api/projects/{id} */
export async function adminUpdateProject(
  id: string,
  payload: ProjectUpdatePayload,
): Promise<AdminProjectDetail> {
  const res = await adminFetch(`/admin/api/projects/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
  return res.json() as Promise<AdminProjectDetail>
}

/** PATCH /admin/api/projects/{id}/publish */
export async function adminPublishProject(id: string): Promise<AdminProjectDetail> {
  const res = await adminFetch(`/admin/api/projects/${id}/publish`, { method: 'PATCH' })
  return res.json() as Promise<AdminProjectDetail>
}

/** PATCH /admin/api/projects/{id}/unpublish */
export async function adminUnpublishProject(id: string): Promise<AdminProjectDetail> {
  const res = await adminFetch(`/admin/api/projects/${id}/unpublish`, { method: 'PATCH' })
  return res.json() as Promise<AdminProjectDetail>
}

/** PATCH /admin/api/projects/{id}/archive */
export async function adminArchiveProject(id: string): Promise<AdminProjectDetail> {
  const res = await adminFetch(`/admin/api/projects/${id}/archive`, { method: 'PATCH' })
  return res.json() as Promise<AdminProjectDetail>
}

/** PATCH /admin/api/projects/{id}/feature */
export async function adminFeatureProject(id: string): Promise<AdminProjectDetail> {
  const res = await adminFetch(`/admin/api/projects/${id}/feature`, { method: 'PATCH' })
  return res.json() as Promise<AdminProjectDetail>
}

/** DELETE /admin/api/projects/{id} */
export async function adminDeleteProject(id: string): Promise<void> {
  await adminFetch(`/admin/api/projects/${id}`, { method: 'DELETE' })
}

/** PATCH /admin/api/projects/reorder */
export async function adminReorderProjects(payload: ProjectReorderPayload): Promise<void> {
  await adminFetch('/admin/api/projects/reorder', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

// ─── Availability ─────────────────────────────────────────────────────────────

export type AdminAvailabilityStatus = 'available' | 'limited' | 'unavailable'

export interface AdminAvailabilityOut {
  id: number
  status: AdminAvailabilityStatus
  available_from: string | null
  message: string | null
  notice_period_weeks: number | null
  updated_at: string
}

export interface AvailabilityUpdatePayload {
  status: AdminAvailabilityStatus
  available_from?: string | null
  message?: string | null
  notice_period_weeks?: number | null
}

/** GET /admin/api/availability */
export async function adminGetAvailability(): Promise<AdminAvailabilityOut> {
  const res = await adminFetch('/admin/api/availability')
  return res.json() as Promise<AdminAvailabilityOut>
}

/** PUT /admin/api/availability */
export async function adminUpdateAvailability(
  payload: AvailabilityUpdatePayload,
): Promise<AdminAvailabilityOut> {
  const res = await adminFetch('/admin/api/availability', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
  return res.json() as Promise<AdminAvailabilityOut>
}

// ─── Settings / Profile ───────────────────────────────────────────────────────

export interface AdminProfileOut {
  name: string
  role: string
  tagline: string
  bio: string | null
  github: string | null
  linkedin: string | null
  email: string | null
  twitter_handle: string | null
}

export interface ProfileUpdatePayload {
  name: string
  role: string
  tagline: string
  bio?: string | null
  github?: string | null
  linkedin?: string | null
  email?: string | null
  twitter_handle?: string | null
}

export interface PasswordChangePayload {
  current_password: string
  new_password: string
}

/** GET /admin/api/settings/profile */
export async function adminGetProfile(): Promise<AdminProfileOut> {
  const res = await adminFetch('/admin/api/settings/profile')
  return res.json() as Promise<AdminProfileOut>
}

/** PUT /admin/api/settings/profile */
export async function adminUpdateProfile(
  payload: ProfileUpdatePayload,
): Promise<AdminProfileOut> {
  const res = await adminFetch('/admin/api/settings/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
  return res.json() as Promise<AdminProfileOut>
}

/** PATCH /admin/api/auth/password */
export async function adminChangePassword(
  payload: PasswordChangePayload,
): Promise<void> {
  await adminFetch('/admin/api/auth/password', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

// ─── Resume (admin) ───────────────────────────────────────────────────────────

export type CredentialStatus = 'Completed' | 'In progress' | 'Planned' | 'Self-directed'

export interface AdminResumeProfileOut {
  headline: string
  summary_paragraphs: string[]
  pdf_url: string | null
  updated_at: string
}

export interface AdminResumeExperienceOut {
  id: string
  role: string
  context: string
  period: string
  highlights: string[]
  sort_order: number
  updated_at: string
}

export interface AdminResumeSkillGroupOut {
  id: string
  group_name: string
  skills: string[]
  sort_order: number
  updated_at: string
}

export interface AdminResumeEducationOut {
  id: string
  institution: string
  degree: string
  status: string
  notes: string | null
  sort_order: number
  updated_at: string
}

export interface AdminResumeCertificationOut {
  id: string
  title: string
  provider: string
  status: string
  sort_order: number
  updated_at: string
}

export interface AdminResumeOut {
  profile: AdminResumeProfileOut
  experience: AdminResumeExperienceOut[]
  skill_groups: AdminResumeSkillGroupOut[]
  education: AdminResumeEducationOut[]
  certifications: AdminResumeCertificationOut[]
}

export interface ResumeProfileUpdatePayload {
  headline: string
  summary_paragraphs: string[]
  pdf_url?: string | null
}

export interface ResumeExperiencePayload {
  role: string
  context: string
  period: string
  highlights: string[]
}

export interface ResumeSkillGroupPayload {
  group_name: string
  skills: string[]
}

export interface ResumeEducationPayload {
  institution: string
  degree: string
  status: CredentialStatus
  notes?: string | null
}

export interface ResumeCertificationPayload {
  title: string
  provider: string
  status: CredentialStatus
}

/** GET /admin/api/resume */
export async function adminGetResume(): Promise<AdminResumeOut> {
  const res = await adminFetch('/admin/api/resume')
  return res.json() as Promise<AdminResumeOut>
}

/** PUT /admin/api/resume/profile */
export async function adminUpdateResumeProfile(
  payload: ResumeProfileUpdatePayload,
): Promise<AdminResumeProfileOut> {
  const res = await adminFetch('/admin/api/resume/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
  return res.json() as Promise<AdminResumeProfileOut>
}

/** POST /admin/api/resume/experience */
export async function adminCreateExperience(
  payload: ResumeExperiencePayload,
): Promise<AdminResumeExperienceOut> {
  const res = await adminFetch('/admin/api/resume/experience', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return res.json() as Promise<AdminResumeExperienceOut>
}

/** PUT /admin/api/resume/experience/{id} */
export async function adminUpdateExperience(
  id: string,
  payload: ResumeExperiencePayload,
): Promise<AdminResumeExperienceOut> {
  const res = await adminFetch(`/admin/api/resume/experience/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
  return res.json() as Promise<AdminResumeExperienceOut>
}

/** DELETE /admin/api/resume/experience/{id} */
export async function adminDeleteExperience(id: string): Promise<void> {
  await adminFetch(`/admin/api/resume/experience/${id}`, { method: 'DELETE' })
}

/** POST /admin/api/resume/skills */
export async function adminCreateSkillGroup(
  payload: ResumeSkillGroupPayload,
): Promise<AdminResumeSkillGroupOut> {
  const res = await adminFetch('/admin/api/resume/skills', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return res.json() as Promise<AdminResumeSkillGroupOut>
}

/** PUT /admin/api/resume/skills/{id} */
export async function adminUpdateSkillGroup(
  id: string,
  payload: ResumeSkillGroupPayload,
): Promise<AdminResumeSkillGroupOut> {
  const res = await adminFetch(`/admin/api/resume/skills/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
  return res.json() as Promise<AdminResumeSkillGroupOut>
}

/** DELETE /admin/api/resume/skills/{id} */
export async function adminDeleteSkillGroup(id: string): Promise<void> {
  await adminFetch(`/admin/api/resume/skills/${id}`, { method: 'DELETE' })
}

/** POST /admin/api/resume/education */
export async function adminCreateEducation(
  payload: ResumeEducationPayload,
): Promise<AdminResumeEducationOut> {
  const res = await adminFetch('/admin/api/resume/education', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return res.json() as Promise<AdminResumeEducationOut>
}

/** PUT /admin/api/resume/education/{id} */
export async function adminUpdateEducation(
  id: string,
  payload: ResumeEducationPayload,
): Promise<AdminResumeEducationOut> {
  const res = await adminFetch(`/admin/api/resume/education/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
  return res.json() as Promise<AdminResumeEducationOut>
}

/** DELETE /admin/api/resume/education/{id} */
export async function adminDeleteEducation(id: string): Promise<void> {
  await adminFetch(`/admin/api/resume/education/${id}`, { method: 'DELETE' })
}

/** POST /admin/api/resume/certifications */
export async function adminCreateCertification(
  payload: ResumeCertificationPayload,
): Promise<AdminResumeCertificationOut> {
  const res = await adminFetch('/admin/api/resume/certifications', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return res.json() as Promise<AdminResumeCertificationOut>
}

/** PUT /admin/api/resume/certifications/{id} */
export async function adminUpdateCertification(
  id: string,
  payload: ResumeCertificationPayload,
): Promise<AdminResumeCertificationOut> {
  const res = await adminFetch(`/admin/api/resume/certifications/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
  return res.json() as Promise<AdminResumeCertificationOut>
}

/** DELETE /admin/api/resume/certifications/{id} */
export async function adminDeleteCertification(id: string): Promise<void> {
  await adminFetch(`/admin/api/resume/certifications/${id}`, { method: 'DELETE' })
}

// ─── Case Studies ─────────────────────────────────────────────────────────────

export interface AdminCaseStudyOut {
  id: string
  slug: string
  status: 'draft' | 'published'
  disclaimer: string | null
  content: Record<string, unknown>
  published_at: string | null
  created_at: string
  updated_at: string
}

export interface CaseStudyCreatePayload {
  slug: string
  disclaimer?: string | null
  content?: Record<string, unknown>
}

export interface CaseStudyUpdatePayload {
  slug?: string
  disclaimer?: string | null
  content?: Record<string, unknown>
}

/** GET /admin/api/case-studies */
export async function adminListCaseStudies(): Promise<AdminCaseStudyOut[]> {
  const res = await adminFetch('/admin/api/case-studies')
  return res.json() as Promise<AdminCaseStudyOut[]>
}

/** GET /admin/api/case-studies/:id */
export async function adminGetCaseStudy(id: string): Promise<AdminCaseStudyOut> {
  const res = await adminFetch(`/admin/api/case-studies/${id}`)
  return res.json() as Promise<AdminCaseStudyOut>
}

/** POST /admin/api/case-studies */
export async function adminCreateCaseStudy(
  payload: CaseStudyCreatePayload,
): Promise<AdminCaseStudyOut> {
  const res = await adminFetch('/admin/api/case-studies', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return res.json() as Promise<AdminCaseStudyOut>
}

/** PUT /admin/api/case-studies/:id */
export async function adminUpdateCaseStudy(
  id: string,
  payload: CaseStudyUpdatePayload,
): Promise<AdminCaseStudyOut> {
  const res = await adminFetch(`/admin/api/case-studies/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
  return res.json() as Promise<AdminCaseStudyOut>
}

/** PATCH /admin/api/case-studies/:id/publish */
export async function adminPublishCaseStudy(id: string): Promise<AdminCaseStudyOut> {
  const res = await adminFetch(`/admin/api/case-studies/${id}/publish`, { method: 'PATCH' })
  return res.json() as Promise<AdminCaseStudyOut>
}

/** PATCH /admin/api/case-studies/:id/unpublish */
export async function adminUnpublishCaseStudy(id: string): Promise<AdminCaseStudyOut> {
  const res = await adminFetch(`/admin/api/case-studies/${id}/unpublish`, { method: 'PATCH' })
  return res.json() as Promise<AdminCaseStudyOut>
}

/** DELETE /admin/api/case-studies/:id */
export async function adminDeleteCaseStudy(id: string): Promise<void> {
  await adminFetch(`/admin/api/case-studies/${id}`, { method: 'DELETE' })
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export type AnalyticsPeriod = '7d' | '30d' | 'all'

export interface DailyViews {
  date: string
  views: number
}

export interface AnalyticsSummaryOut {
  period: AnalyticsPeriod
  total_views: number
  unique_sessions: number
  top_page: string | null
  daily: DailyViews[]
}

export interface PageBreakdown {
  path: string
  views: number
}

export interface ReferrerBreakdown {
  referrer: string
  views: number
}

export interface CountryBreakdown {
  country: string
  views: number
}

export interface AnalyticsPagesOut {
  period: string
  pages: PageBreakdown[]
}

export interface AnalyticsReferrersOut {
  period: string
  referrers: ReferrerBreakdown[]
}

export interface AnalyticsCountriesOut {
  period: string
  countries: CountryBreakdown[]
}

/** GET /admin/api/analytics/summary */
export async function adminGetAnalyticsSummary(
  period: AnalyticsPeriod = '7d',
): Promise<AnalyticsSummaryOut> {
  const res = await adminFetch(`/admin/api/analytics/summary?period=${period}`)
  return res.json() as Promise<AnalyticsSummaryOut>
}

/** GET /admin/api/analytics/pages */
export async function adminGetAnalyticsPages(
  period: AnalyticsPeriod = '7d',
  limit = 10,
): Promise<AnalyticsPagesOut> {
  const res = await adminFetch(
    `/admin/api/analytics/pages?period=${period}&limit=${limit}`,
  )
  return res.json() as Promise<AnalyticsPagesOut>
}

/** GET /admin/api/analytics/referrers */
export async function adminGetAnalyticsReferrers(
  period: AnalyticsPeriod = '7d',
  limit = 10,
): Promise<AnalyticsReferrersOut> {
  const res = await adminFetch(
    `/admin/api/analytics/referrers?period=${period}&limit=${limit}`,
  )
  return res.json() as Promise<AnalyticsReferrersOut>
}

/** GET /admin/api/analytics/countries */
export async function adminGetAnalyticsCountries(
  period: AnalyticsPeriod = '7d',
  limit = 10,
): Promise<AnalyticsCountriesOut> {
  const res = await adminFetch(
    `/admin/api/analytics/countries?period=${period}&limit=${limit}`,
  )
  return res.json() as Promise<AnalyticsCountriesOut>
}

// ─── Newsletter ───────────────────────────────────────────────────────────────

export type SubscriberStatus = 'pending' | 'active' | 'unsubscribed'

export interface AdminSubscriberOut {
  id: string
  email: string
  status: SubscriberStatus
  source: string | null
  confirmed_at: string | null
  unsubscribed_at: string | null
  created_at: string
}

export interface AdminSubscribersPage {
  items: AdminSubscriberOut[]
  total: number
  page: number
  page_size: number
  pages: number
}

export interface SubscribersQuery {
  page?: number
  page_size?: number
  search?: string
  status?: SubscriberStatus | null
}

/** GET /admin/api/newsletter/subscribers */
export async function adminListSubscribers(
  query: SubscribersQuery = {},
): Promise<AdminSubscribersPage> {
  const params = new URLSearchParams()
  if (query.page != null) params.set('page', String(query.page))
  if (query.page_size != null) params.set('page_size', String(query.page_size))
  if (query.search?.trim()) params.set('search', query.search.trim())
  if (query.status) params.set('status', query.status)
  const qs = params.toString()
  const res = await adminFetch(`/admin/api/newsletter/subscribers${qs ? `?${qs}` : ''}`)
  return res.json() as Promise<AdminSubscribersPage>
}

/** Returns the URL for downloading subscriber CSV — use as an <a href>. */
export function adminSubscribersExportUrl(): string {
  return '/admin/api/newsletter/subscribers/export'
}

/** DELETE /admin/api/newsletter/subscribers/{id} */
export async function adminDeleteSubscriber(id: string): Promise<void> {
  await adminFetch(`/admin/api/newsletter/subscribers/${id}`, { method: 'DELETE' })
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export interface AuditLogEntry {
  id: string
  actor: string
  action: string
  resource_type: string | null
  resource_id: string | null
  created_at: string
}

export interface AvailabilitySummary {
  status: AdminAvailabilityStatus
  message: string | null
}

export interface DashboardSummaryOut {
  unread_messages: number
  total_articles: number
  published_articles: number
  total_projects: number
  active_subscribers: number
  views_7d: number
  unique_sessions_7d: number
  availability: AvailabilitySummary | null
  recent_activity: AuditLogEntry[]
}

/** GET /admin/api/dashboard/summary */
export async function adminGetDashboardSummary(): Promise<DashboardSummaryOut> {
  const res = await adminFetch('/admin/api/dashboard/summary')
  return res.json() as Promise<DashboardSummaryOut>
}
