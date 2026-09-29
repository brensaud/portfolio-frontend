import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as admin from '@/lib/admin-api'
import * as projects from '@/lib/projects-api'
import * as articles from '@/lib/articles-api'
import { submitContactMessage, ApiError, NetworkError } from '@/lib/contact-api'
import { subscribeNewsletter } from '@/lib/newsletter-api'
import { getResume } from '@/lib/resume-api'
import { getCaseStudy, toCaseStudy } from '@/lib/case-study-api'

const fetchMock = vi.fn<typeof fetch>()
const result = { id: 'server-id', message: 'Saved' }
beforeEach(() => {
  fetchMock.mockReset().mockImplementation(async () => Response.json(result))
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => vi.unstubAllGlobals())

function request() {
  const [url, init] = fetchMock.mock.calls.at(-1)!
  return { url: new URL(String(url), 'http://localhost'), init }
}

describe('Admin HTTP boundary contracts', () => {
  it.each([
    ['/auth/me', admin.adminMe],
    ['/contact-messages', admin.adminGetContactMessages],
    ['/contact-messages/id', () => admin.adminGetContactMessage('id')],
    ['/articles', admin.adminGetArticles],
    ['/articles/id', () => admin.adminGetArticle('id')],
    ['/projects', admin.adminGetProjects],
    ['/projects/id', () => admin.adminGetProject('id')],
    ['/availability', admin.adminGetAvailability],
    ['/settings/profile', admin.adminGetProfile],
    ['/resume', admin.adminGetResume],
    ['/case-studies', admin.adminListCaseStudies],
    ['/case-studies/id', () => admin.adminGetCaseStudy('id')],
    ['/newsletter/subscribers', admin.adminListSubscribers],
    ['/dashboard/summary', admin.adminGetDashboardSummary],
  ] as const)(
    'reads %s with HTTPOnly-cookie credentials and JSON negotiation',
    async (path, call) => {
      expect(await call()).toEqual(result)
      expect(request().url.pathname).toBe(`/admin/api${path}`)
      expect(request().url.search).toBe('')
      expect(request().init).toMatchObject({
        credentials: 'include',
        headers: { Accept: 'application/json' },
      })
      expect(new Headers(request().init?.headers).has('Authorization')).toBe(false)
    },
  )

  it.each([
    ['contact-messages', admin.adminGetContactMessages, 'read'],
    ['articles', admin.adminGetArticles, 'draft'],
    ['projects', admin.adminGetProjects, 'published'],
  ] as const)(
    'encodes %s list pagination, literal search and sorting',
    async (resource, call, status) => {
      // Each endpoint has its own status union; the shared fields are identical.
      const query = {
        page: 2,
        page_size: 7,
        search: '  C++ & 100%  ',
        sort: 'created_at_asc' as const,
      }
      if (resource === 'contact-messages')
        await admin.adminGetContactMessages({ ...query, status: 'read' })
      else if (resource === 'articles') await admin.adminGetArticles({ ...query, status: 'draft' })
      else await admin.adminGetProjects({ ...query, status: 'published' })
      expect(Object.fromEntries(request().url.searchParams)).toEqual({
        page: '2',
        page_size: '7',
        search: 'C++ & 100%',
        sort: 'created_at_asc',
        status,
      })
      await call({ search: '   ' })
      expect(request().url.search).toBe('')
    },
  )

  it.each([
    ['/contact-messages/id/read', () => admin.adminMarkRead('id')],
    ['/contact-messages/id/unread', () => admin.adminMarkUnread('id')],
    ['/contact-messages/id/archive', () => admin.adminArchiveMessage('id')],
    ['/articles/id/publish', () => admin.adminPublishArticle('id')],
    ['/articles/id/unpublish', () => admin.adminUnpublishArticle('id')],
    ['/articles/id/archive', () => admin.adminArchiveArticle('id')],
    ['/projects/id/publish', () => admin.adminPublishProject('id')],
    ['/projects/id/unpublish', () => admin.adminUnpublishProject('id')],
    ['/projects/id/archive', () => admin.adminArchiveProject('id')],
    ['/projects/id/feature', () => admin.adminFeatureProject('id')],
    ['/case-studies/id/publish', () => admin.adminPublishCaseStudy('id')],
    ['/case-studies/id/unpublish', () => admin.adminUnpublishCaseStudy('id')],
  ] as const)('sends PATCH %s and returns the server state', async (path, call) => {
    expect(await call()).toEqual(result)
    expect(request().url.pathname).toBe(`/admin/api${path}`)
    expect(request().init).toMatchObject({ method: 'PATCH', credentials: 'include' })
  })

  it.each([
    ['/contact-messages/id', () => admin.adminDeleteMessage('id')],
    ['/articles/id', () => admin.adminDeleteArticle('id')],
    ['/projects/id', () => admin.adminDeleteProject('id')],
    ['/resume/experience/id', () => admin.adminDeleteExperience('id')],
    ['/resume/skills/id', () => admin.adminDeleteSkillGroup('id')],
    ['/resume/education/id', () => admin.adminDeleteEducation('id')],
    ['/resume/certifications/id', () => admin.adminDeleteCertification('id')],
    ['/case-studies/id', () => admin.adminDeleteCaseStudy('id')],
    ['/newsletter/subscribers/id', () => admin.adminDeleteSubscriber('id')],
  ] as const)('accepts an empty 204 response from DELETE %s', async (path, call) => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    expect(await call()).toBeUndefined()
    expect(request().url.pathname).toBe(`/admin/api${path}`)
    expect(request().init).toMatchObject({ method: 'DELETE', credentials: 'include' })
  })

  const project = {
    title: 'Project',
    description: 'Description',
    category: 'Backend',
    subtitle: null,
    is_featured: false,
    display_order: 0,
    links: [],
    tech_stack: [],
  }
  const article = {
    title: 'Article',
    summary: 'Summary',
    category: 'Backend',
    body: null,
    tags: [],
    featured: false,
  }
  const profile = { name: 'Admin', role: 'Engineer', tagline: 'Tagline', bio: null }
  const experience = { role: 'Engineer', context: 'Portfolio', period: '2026', highlights: [] }
  const skill = { group_name: 'Backend', skills: ['Python'] }
  const education = {
    institution: 'Independent',
    degree: 'Computing',
    status: 'In progress' as const,
    notes: null,
  }
  const certification = { title: 'Learning', provider: 'Independent', status: 'Planned' as const }
  it.each([
    [
      'POST',
      '/auth/login',
      { email: 'admin@example.com', password: ' password ' },
      () => admin.adminLogin({ email: 'admin@example.com', password: ' password ' }),
    ],
    ['POST', '/projects', project, () => admin.adminCreateProject(project)],
    ['PUT', '/projects/id', project, () => admin.adminUpdateProject('id', project)],
    [
      'PATCH',
      '/projects/reorder',
      { items: [{ id: 'id', display_order: 0 }] },
      () => admin.adminReorderProjects({ items: [{ id: 'id', display_order: 0 }] }),
    ],
    ['POST', '/articles', article, () => admin.adminCreateArticle(article)],
    ['PUT', '/articles/id', article, () => admin.adminUpdateArticle('id', article)],
    [
      'PUT',
      '/availability',
      { status: 'available', available_from: null },
      () => admin.adminUpdateAvailability({ status: 'available', available_from: null }),
    ],
    ['PUT', '/settings/profile', profile, () => admin.adminUpdateProfile(profile)],
    [
      'PATCH',
      '/auth/password',
      { current_password: 'old', new_password: 'new-password' },
      () => admin.adminChangePassword({ current_password: 'old', new_password: 'new-password' }),
    ],
    [
      'PUT',
      '/resume/profile',
      { headline: 'Engineer', summary_paragraphs: [], pdf_url: null },
      () =>
        admin.adminUpdateResumeProfile({
          headline: 'Engineer',
          summary_paragraphs: [],
          pdf_url: null,
        }),
    ],
    ['POST', '/resume/experience', experience, () => admin.adminCreateExperience(experience)],
    [
      'PUT',
      '/resume/experience/id',
      experience,
      () => admin.adminUpdateExperience('id', experience),
    ],
    ['POST', '/resume/skills', skill, () => admin.adminCreateSkillGroup(skill)],
    ['PUT', '/resume/skills/id', skill, () => admin.adminUpdateSkillGroup('id', skill)],
    ['POST', '/resume/education', education, () => admin.adminCreateEducation(education)],
    ['PUT', '/resume/education/id', education, () => admin.adminUpdateEducation('id', education)],
    [
      'POST',
      '/resume/certifications',
      certification,
      () => admin.adminCreateCertification(certification),
    ],
    [
      'PUT',
      '/resume/certifications/id',
      certification,
      () => admin.adminUpdateCertification('id', certification),
    ],
    [
      'POST',
      '/case-studies',
      { slug: 'project', content: {} },
      () => admin.adminCreateCaseStudy({ slug: 'project', content: {} }),
    ],
    [
      'PUT',
      '/case-studies/id',
      { disclaimer: null },
      () => admin.adminUpdateCaseStudy('id', { disclaimer: null }),
    ],
  ] as const)(
    'serializes %s %s without dropping explicit null, false, zero or empty arrays',
    async (method, path, body, call) => {
      await call()
      expect(request().url.pathname).toBe(`/admin/api${path}`)
      expect(request().init).toMatchObject({ method, credentials: 'include' })
      expect(JSON.parse(String(request().init?.body))).toEqual(body)
    },
  )

  it('uses POST for refresh/logout and treats only unauthorized session responses as logged out', async () => {
    expect(await admin.adminRefresh()).toEqual(result)
    expect(request().init?.method).toBe('POST')
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    await admin.adminLogout()
    expect(request().url.pathname).toBe('/admin/api/auth/logout')
    expect(request().init?.method).toBe('POST')
    for (const call of [admin.adminMe, admin.adminRefresh]) {
      fetchMock.mockImplementation(async () =>
        Response.json({ detail: 'Expired' }, { status: 401 }),
      )
      expect(await call()).toBeNull()
      fetchMock.mockImplementation(async () =>
        Response.json({ detail: 'Unavailable' }, { status: 503 }),
      )
      await expect(call()).rejects.toMatchObject({ status: 503, detail: 'Unavailable' })
    }
  })

  it('preserves rate-limit retry information and safely handles non-JSON failures', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ detail: 'Slow down' }, { status: 429, headers: { 'Retry-After': '60' } }),
    )
    await expect(admin.adminGetProjects()).rejects.toMatchObject({
      status: 429,
      retryAfter: 60,
      detail: 'Slow down',
    })
    for (const response of [
      new Response('upstream failure', { status: 502 }),
      Response.json({ detail: [{ msg: 'Invalid' }] }, { status: 422 }),
    ]) {
      fetchMock.mockResolvedValue(response)
      await expect(admin.adminGetProjects()).rejects.toMatchObject({
        detail: 'An unexpected error occurred.',
        retryAfter: null,
      })
    }
    const cause = new Error('Offline')
    fetchMock.mockRejectedValue(cause)
    await expect(admin.adminGetProjects()).rejects.toMatchObject({
      name: 'AdminNetworkError',
      cause,
    })
  })

  it('encodes subscriber filters and analytics periods without changing the export path', async () => {
    await admin.adminListSubscribers({ page: 2, page_size: 5, search: ' A+B ', status: 'active' })
    expect(Object.fromEntries(request().url.searchParams)).toEqual({
      page: '2',
      page_size: '5',
      search: 'A+B',
      status: 'active',
    })
    expect(admin.adminSubscribersExportUrl()).toBe('/admin/api/newsletter/subscribers/export')
    for (const call of [
      admin.adminGetAnalyticsSummary,
      admin.adminGetAnalyticsPages,
      admin.adminGetAnalyticsReferrers,
      admin.adminGetAnalyticsCountries,
    ]) {
      await call('30d')
      expect(request().url.searchParams.get('period')).toBe('30d')
      expect(request().init?.credentials).toBe('include')
    }
  })
})

describe('Public API failure and query contracts', () => {
  it.each([
    [
      'projects',
      projects.getProjects,
      projects.getProject,
      'ProjectApiError',
      'ProjectNetworkError',
    ],
    [
      'articles',
      articles.getArticles,
      articles.getArticle,
      'ArticleApiError',
      'ArticleNetworkError',
    ],
  ] as const)(
    'preserves %s filters, false values, public credentials and errors',
    async (resource, list, detail, errorName, networkName) => {
      await list({ page: 2, page_size: 5, category: 'AI & Backend', featured: false })
      expect(request().url.pathname).toBe(`/api/v1/${resource}`)
      expect(Object.fromEntries(request().url.searchParams)).toEqual({
        page: '2',
        page_size: '5',
        category: 'AI & Backend',
        featured: 'false',
      })
      expect(request().init?.credentials).toBeUndefined()
      await list()
      expect(request().url.search).toBe('')
      expect(await detail('slug')).toEqual(result)
      expect(request().url.pathname).toBe(`/api/v1/${resource}/slug`)
      fetchMock.mockResolvedValue(Response.json({ detail: 'Not published' }, { status: 404 }))
      await expect(detail('hidden')).rejects.toMatchObject({
        name: errorName,
        status: 404,
        message: 'Not published',
      })
      fetchMock.mockResolvedValue(new Response('unavailable', { status: 503 }))
      await expect(list()).rejects.toMatchObject({ message: 'An unexpected error occurred.' })
      fetchMock.mockRejectedValue(new Error('Offline'))
      await expect(list()).rejects.toMatchObject({ name: networkName })
    },
  )

  it('submits contact JSON and exposes validation, rate-limit and offline failures', async () => {
    const body = {
      name: 'Visitor',
      email: 'visitor@example.com',
      subject: 'Hello',
      message: 'A useful message with enough content.',
    }
    await submitContactMessage(body)
    expect(request().url.pathname).toBe('/api/v1/contact/messages')
    expect(request().init?.method).toBe('POST')
    expect(JSON.parse(String(request().init?.body))).toEqual(body)
    for (const status of [422, 429]) {
      fetchMock.mockResolvedValue(
        Response.json({ detail: [{ loc: ['body'], msg: 'Invalid', type: 'invalid' }] }, { status }),
      )
      await expect(submitContactMessage(body)).rejects.toMatchObject({
        isValidation: status === 422,
        isRateLimit: status === 429,
      })
    }
    fetchMock.mockResolvedValue(new Response('upstream error', { status: 500 }))
    await expect(submitContactMessage(body)).rejects.toBeInstanceOf(ApiError)
    fetchMock.mockRejectedValue(new Error('Offline'))
    await expect(submitContactMessage(body)).rejects.toBeInstanceOf(NetworkError)
  })

  it('preserves newsletter source attribution and server error messages', async () => {
    await subscribeNewsletter('reader@example.com', 'writing')
    expect(JSON.parse(String(request().init?.body))).toEqual({
      email: 'reader@example.com',
      source: 'writing',
    })
    fetchMock.mockResolvedValue(Response.json({ detail: 'Try later' }, { status: 429 }))
    await expect(subscribeNewsletter('reader@example.com')).rejects.toThrow('Try later')
    fetchMock.mockResolvedValue(new Response('Bad gateway', { status: 502 }))
    await expect(subscribeNewsletter('reader@example.com')).rejects.toThrow(
      'Subscription failed. Please try again.',
    )
  })

  it('loads availability and resume data, and rejects unavailable resume data', async () => {
    expect(await projects.getAvailability()).toEqual(result)
    expect(request().url.pathname).toBe('/api/v1/availability')
    expect(await getResume()).toEqual(result)
    expect(request().url.pathname).toBe('/api/v1/resume')
    fetchMock.mockResolvedValue(new Response(null, { status: 503 }))
    await expect(getResume()).rejects.toThrow('Failed to load resume: 503')
  })

  it('encodes case-study slugs and preserves missing-resource status', async () => {
    expect(await getCaseStudy('a/b')).toEqual(result)
    expect(request().url.pathname).toBe('/api/v1/projects/a%2Fb/case-study')
    fetchMock.mockResolvedValue(new Response(null, { status: 404 }))
    await expect(getCaseStudy('missing')).rejects.toMatchObject({ status: 404 })
    expect(
      toCaseStudy({
        slug: 'project',
        disclaimer: null,
        status: 'published',
        published_at: null,
        content: {} as Parameters<typeof toCaseStudy>[0]['content'],
      }),
    ).toEqual({ slug: 'project' })
  })
})
