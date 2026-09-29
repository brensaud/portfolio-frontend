import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { type ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'sonner'
import * as articles from '@/features/admin/articles/use-admin-articles'
import * as cases from '@/features/admin/case-studies/use-admin-case-studies'
import * as resume from '@/features/admin/resume/use-admin-resume'
import * as availability from '@/features/admin/availability/use-admin-availability'
import * as settings from '@/features/admin/settings/use-admin-settings'
import * as analytics from '@/features/admin/analytics/use-admin-analytics'
import * as newsletter from '@/features/admin/newsletter/use-admin-newsletter'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const fetchMock = vi.fn<typeof fetch>()
const clients: QueryClient[] = []
const changed = { id: 'item', title: 'Updated title' }
beforeEach(() => {
  vi.clearAllMocks()
  fetchMock.mockReset().mockImplementation(async () => Response.json(changed))
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => {
  cleanup()
  clients.splice(0).forEach((client) => client.clear())
  vi.unstubAllGlobals()
})
function setup<T>(hook: () => T) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  clients.push(client)
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
  return { client, ...renderHook(hook, { wrapper: Wrapper }) }
}

describe('Existing admin query error recovery', () => {
  const queries: Array<{
    name: string
    path: string
    useQuery: () => {
      isError: boolean
      isSuccess: boolean
      data: unknown
      refetch: () => Promise<unknown>
    }
  }> = [
    {
      name: 'article list',
      path: '/admin/api/articles',
      useQuery: () =>
        articles.useAdminArticles({
          page: 2,
          pageSize: 5,
          status: 'draft',
          search: 'API',
          sort: 'created_at_desc',
        }),
    },
    {
      name: 'article detail',
      path: '/admin/api/articles/item',
      useQuery: () => articles.useAdminArticle('item'),
    },
    {
      name: 'case-study list',
      path: '/admin/api/case-studies',
      useQuery: cases.useAdminCaseStudies,
    },
    {
      name: 'case-study detail',
      path: '/admin/api/case-studies/item',
      useQuery: () => cases.useAdminCaseStudy('item'),
    },
    { name: 'resume', path: '/admin/api/resume', useQuery: resume.useAdminResume },
    {
      name: 'availability',
      path: '/admin/api/availability',
      useQuery: availability.useAdminAvailability,
    },
    { name: 'profile', path: '/admin/api/settings/profile', useQuery: settings.useAdminProfile },
    {
      name: 'subscribers',
      path: '/admin/api/newsletter/subscribers',
      useQuery: () => newsletter.useAdminSubscribers({ page: 2 }),
    },
    {
      name: 'analytics summary',
      path: '/admin/api/analytics/summary',
      useQuery: analytics.useAnalyticsSummary,
    },
    {
      name: 'analytics pages',
      path: '/admin/api/analytics/pages',
      useQuery: analytics.useAnalyticsPages,
    },
    {
      name: 'analytics referrers',
      path: '/admin/api/analytics/referrers',
      useQuery: analytics.useAnalyticsReferrers,
    },
    {
      name: 'analytics countries',
      path: '/admin/api/analytics/countries',
      useQuery: analytics.useAnalyticsCountries,
    },
  ]
  it.each(queries)(
    '$name exposes failed requests and recovers on explicit refetch',
    async ({ useQuery, path }) => {
      fetchMock.mockResolvedValueOnce(Response.json({ detail: 'Unavailable' }, { status: 503 }))
      const { result } = setup(useQuery)
      await waitFor(() => expect(result.current.isError).toBe(true))
      expect(new URL(String(fetchMock.mock.calls[0]![0])).pathname).toBe(path)
      expect(result.current.data).toBeUndefined()
      await act(async () => {
        await result.current.refetch()
      })
      await waitFor(() => expect(result.current.isSuccess).toBe(true))
      expect(result.current.data).toEqual(changed)
    },
  )
})

describe('Existing admin mutation cache contracts', () => {
  const experience = { role: 'Engineer', context: 'Portfolio', period: '2026', highlights: [] }
  const skill = { group_name: 'Backend', skills: ['Python'] }
  const education = { institution: 'Independent', degree: 'Computing', status: 'Planned' as const }
  const certification = { title: 'Learning', provider: 'Independent', status: 'Planned' as const }
  const entries: Array<{
    name: string
    key: readonly string[]
    detail?: readonly string[]
    useRun: () => () => Promise<unknown>
  }> = [
    {
      name: 'create article',
      key: ['admin', 'articles'],
      useRun: () => {
        const m = articles.useCreateArticle()
        return () => m.mutateAsync({ title: 'Title', category: 'Backend', summary: 'Summary' })
      },
    },
    {
      name: 'update article',
      key: ['admin', 'articles'],
      detail: ['admin', 'articles', 'item'],
      useRun: () => {
        const m = articles.useUpdateArticle()
        return () => m.mutateAsync({ id: 'item', payload: { title: 'Updated title' } })
      },
    },
    {
      name: 'publish article',
      key: ['admin', 'articles'],
      detail: ['admin', 'articles', 'item'],
      useRun: () => {
        const m = articles.usePublishArticle()
        return () => m.mutateAsync('item')
      },
    },
    {
      name: 'unpublish article',
      key: ['admin', 'articles'],
      detail: ['admin', 'articles', 'item'],
      useRun: () => {
        const m = articles.useUnpublishArticle()
        return () => m.mutateAsync('item')
      },
    },
    {
      name: 'archive article',
      key: ['admin', 'articles'],
      detail: ['admin', 'articles', 'item'],
      useRun: () => {
        const m = articles.useArchiveAdminArticle()
        return () => m.mutateAsync('item')
      },
    },
    {
      name: 'delete article',
      key: ['admin', 'articles'],
      useRun: () => {
        const m = articles.useDeleteAdminArticle()
        return () => m.mutateAsync('item')
      },
    },
    {
      name: 'create case study',
      key: ['admin', 'case-studies'],
      useRun: () => {
        const m = cases.useCreateCaseStudy()
        return () => m.mutateAsync({ slug: 'project' })
      },
    },
    {
      name: 'update case study',
      key: ['admin', 'case-studies'],
      detail: ['admin', 'case-studies', 'item'],
      useRun: () => {
        const m = cases.useUpdateCaseStudy('item')
        return () => m.mutateAsync({ disclaimer: null })
      },
    },
    {
      name: 'publish case study',
      key: ['admin', 'case-studies'],
      detail: ['admin', 'case-studies', 'item'],
      useRun: () => {
        const m = cases.usePublishCaseStudy()
        return () => m.mutateAsync('item')
      },
    },
    {
      name: 'unpublish case study',
      key: ['admin', 'case-studies'],
      detail: ['admin', 'case-studies', 'item'],
      useRun: () => {
        const m = cases.useUnpublishCaseStudy()
        return () => m.mutateAsync('item')
      },
    },
    {
      name: 'delete case study',
      key: ['admin', 'case-studies'],
      useRun: () => {
        const m = cases.useDeleteCaseStudy()
        return () => m.mutateAsync('item')
      },
    },
    {
      name: 'create experience',
      key: ['admin', 'resume'],
      useRun: () => {
        const m = resume.useCreateExperience()
        return () => m.mutateAsync(experience)
      },
    },
    {
      name: 'update experience',
      key: ['admin', 'resume'],
      useRun: () => {
        const m = resume.useUpdateExperience()
        return () => m.mutateAsync({ id: 'item', payload: experience })
      },
    },
    {
      name: 'delete experience',
      key: ['admin', 'resume'],
      useRun: () => {
        const m = resume.useDeleteExperience()
        return () => m.mutateAsync('item')
      },
    },
    {
      name: 'create skill group',
      key: ['admin', 'resume'],
      useRun: () => {
        const m = resume.useCreateSkillGroup()
        return () => m.mutateAsync(skill)
      },
    },
    {
      name: 'update skill group',
      key: ['admin', 'resume'],
      useRun: () => {
        const m = resume.useUpdateSkillGroup()
        return () => m.mutateAsync({ id: 'item', payload: skill })
      },
    },
    {
      name: 'delete skill group',
      key: ['admin', 'resume'],
      useRun: () => {
        const m = resume.useDeleteSkillGroup()
        return () => m.mutateAsync('item')
      },
    },
    {
      name: 'create education',
      key: ['admin', 'resume'],
      useRun: () => {
        const m = resume.useCreateEducation()
        return () => m.mutateAsync(education)
      },
    },
    {
      name: 'update education',
      key: ['admin', 'resume'],
      useRun: () => {
        const m = resume.useUpdateEducation()
        return () => m.mutateAsync({ id: 'item', payload: education })
      },
    },
    {
      name: 'delete education',
      key: ['admin', 'resume'],
      useRun: () => {
        const m = resume.useDeleteEducation()
        return () => m.mutateAsync('item')
      },
    },
    {
      name: 'create certification',
      key: ['admin', 'resume'],
      useRun: () => {
        const m = resume.useCreateCertification()
        return () => m.mutateAsync(certification)
      },
    },
    {
      name: 'update certification',
      key: ['admin', 'resume'],
      useRun: () => {
        const m = resume.useUpdateCertification()
        return () => m.mutateAsync({ id: 'item', payload: certification })
      },
    },
    {
      name: 'delete certification',
      key: ['admin', 'resume'],
      useRun: () => {
        const m = resume.useDeleteCertification()
        return () => m.mutateAsync('item')
      },
    },
    {
      name: 'delete subscriber',
      key: ['admin', 'newsletter'],
      useRun: () => {
        const m = newsletter.useDeleteSubscriber()
        return () => m.mutateAsync('item')
      },
    },
  ]
  it.each(entries)(
    '$name preserves cached data on failure and invalidates the list after retry',
    async ({ key, detail, useRun, name }) => {
      const { client, result } = setup(useRun)
      const listKey = [...key, 'list']
      const original = { items: [{ id: 'item', title: 'Old title' }] }
      client.setQueryData(listKey, original)
      if (detail) client.setQueryData(detail, original.items[0])
      fetchMock.mockResolvedValueOnce(Response.json({ detail: 'Mutation failed' }, { status: 503 }))
      await act(async () => {
        await expect(result.current()).rejects.toMatchObject({ status: 503 })
      })
      expect(client.getQueryData(listKey)).toEqual(original)
      expect(client.getQueryState(listKey)?.isInvalidated).toBe(false)
      if (name !== 'delete subscriber') expect(toast.error).toHaveBeenCalledWith('Mutation failed')
      await act(async () => {
        await result.current()
      })
      expect(client.getQueryState(listKey)?.isInvalidated).toBe(true)
      if (detail) expect(client.getQueryData(detail)).toEqual(changed)
      if (name !== 'delete subscriber') expect(toast.success).toHaveBeenCalled()
    },
  )

  it('updates singleton availability/profile caches only after successful responses', async () => {
    const { client, result } = setup(() => ({
      availability: availability.useUpdateAvailability(),
      profile: settings.useUpdateProfile(),
      password: settings.useChangePassword(),
    }))
    await act(async () => {
      await result.current.availability.mutateAsync({ status: 'available', message: null })
      await result.current.profile.mutateAsync({
        name: 'Admin',
        role: 'Engineer',
        tagline: 'Tagline',
      })
      await result.current.password.mutateAsync({
        current_password: 'old',
        new_password: 'new-password',
      })
    })
    expect(client.getQueryData(['admin', 'availability'])).toEqual(changed)
    expect(client.getQueryData(['admin', 'settings', 'profile'])).toEqual(changed)
    expect(toast.success).toHaveBeenCalledWith('Password changed. All sessions revoked.')
    fetchMock.mockRejectedValue(new Error('Offline'))
    await act(async () => {
      await expect(result.current.availability.mutateAsync({ status: 'limited' })).rejects.toThrow()
    })
    expect(client.getQueryData(['admin', 'availability'])).toEqual(changed)
    expect(toast.error).toHaveBeenCalledWith('Connection error. Try again.')
  })

  it('replaces only the resume profile and preserves its existing entries', async () => {
    const { client, result } = setup(resume.useUpdateResumeProfile)
    const experience = [{ id: 'retained-entry' }]
    client.setQueryData(['admin', 'resume'], { profile: { headline: 'Old' }, experience })
    await act(async () => {
      await result.current.mutateAsync({ headline: 'New', summary_paragraphs: [] })
    })
    expect(client.getQueryData(['admin', 'resume'])).toEqual({ profile: changed, experience })
  })
})
