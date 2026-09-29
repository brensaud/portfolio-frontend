import { transferableAbortController } from 'node:util'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '@/routes'
import { ThemeProvider } from '@/components/layout/theme-provider'
import { AdminAuthProvider } from '@/features/admin/auth/admin-auth-provider'
import { CASE_STUDIES } from '@/data/case-studies'
import { type ProjectDetail } from '@/lib/projects-api'
import { type ArticleDetail } from '@/lib/articles-api'

const project: ProjectDetail = {
  id: 'public-project',
  slug: 'interviewpilot-ai',
  title: 'InterviewPilot AI',
  subtitle: 'Interview practice',
  description: 'A published portfolio project',
  category: 'AI',
  status: 'published',
  tech_stack: ['Python', 'FastAPI'],
  is_featured: true,
  display_order: 0,
  thumbnail_url: null,
  links: [{ label: 'Source', href: 'https://github.com/example/project', type: 'github' }],
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}
const article: ArticleDetail = {
  id: 'public-article',
  slug: 'reliable-apis',
  title: 'Reliable APIs',
  summary: 'Practical API design',
  category: 'Backend',
  tags: ['FastAPI'],
  reading_time_minutes: 4,
  featured: true,
  published_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  body: '# API reliability\n\nTest the error paths.\n\n```python\nprint("hello")\n```',
}
const page = <T,>(items: T[]) => ({ items, total: items.length, page: 1, page_size: 12, pages: 1 })
let contactStatus = 201
let failedProjects = false
const fetchMock = vi.fn<typeof fetch>()
const disposers: Array<() => void> = []

beforeEach(() => {
  contactStatus = 201
  failedProjects = false
  localStorage.clear()
  vi.stubGlobal('AbortController', function () {
    return transferableAbortController()
  })
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  )
  vi.stubGlobal('scrollTo', vi.fn())
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
    configurable: true,
    value: vi.fn(),
  })
  fetchMock.mockReset().mockImplementation(async (input, init) => {
    const url = new URL(String(input), 'http://localhost')
    const path = url.pathname
    if (path === '/admin/api/auth/me')
      return Response.json({ detail: 'Authentication required.' }, { status: 401 })
    if (path === '/api/v1/analytics/view') return new Response(null, { status: 204 })
    if (path === '/api/v1/settings/profile')
      return Response.json({
        name: 'Bren Saud',
        role: 'Backend Engineer',
        tagline: 'Useful software',
        bio: 'Build and learn',
        email: 'hello@example.com',
        github: 'https://github.com/example',
        linkedin: null,
        twitter_handle: null,
      })
    if (path === '/api/v1/availability')
      return Response.json({
        status: 'available',
        available_from: null,
        message: null,
        notice_period_weeks: null,
      })
    if (path === '/api/v1/projects') {
      if (failedProjects) return Response.json({ detail: 'Unavailable' }, { status: 503 })
      return Response.json(page(url.searchParams.get('category') === 'DevOps' ? [] : [project]))
    }
    if (path === `/api/v1/projects/${project.slug}`) return Response.json(project)
    if (path === `/api/v1/projects/${project.slug}/case-study`)
      return Response.json({
        slug: project.slug,
        status: 'published',
        published_at: article.published_at,
        disclaimer: CASE_STUDIES[0]!.disclaimer ?? null,
        content: CASE_STUDIES[0],
      })
    if (path === '/api/v1/articles')
      return Response.json(page(url.searchParams.get('category') === 'DevOps' ? [] : [article]))
    if (path === `/api/v1/articles/${article.slug}`) return Response.json(article)
    if (path === '/api/v1/resume')
      return Response.json({
        profile: {
          headline: 'Backend Engineer',
          summary_paragraphs: ['Build useful systems'],
          pdf_url: null,
          updated_at: article.updated_at,
        },
        experience: [
          {
            id: 'experience',
            role: 'Independent projects',
            context: 'Portfolio',
            period: '2026',
            highlights: ['Built API tests'],
            sort_order: 0,
          },
        ],
        skill_groups: [{ id: 'skills', group_name: 'Backend', skills: ['Python'], sort_order: 0 }],
        education: [
          {
            id: 'education',
            institution: 'Independent learning',
            degree: 'Computer science',
            status: 'Ongoing',
            notes: null,
            sort_order: 0,
          },
        ],
        certifications: [],
      })
    if (path === '/api/v1/contact/messages' && init?.method === 'POST')
      return Response.json(
        contactStatus === 201
          ? { id: 'contact', message: 'Thanks for reaching out.', reference_id: 'REF-123' }
          : { detail: 'Please try again later.' },
        { status: contactStatus },
      )
    return Response.json({ detail: 'Not found' }, { status: 404 })
  })
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  cleanup()
  disposers.splice(0).forEach((dispose) => dispose())
  vi.unstubAllGlobals()
})

function setup(path: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  disposers.push(() => {
    router.dispose()
    client.clear()
  })
  render(
    <ThemeProvider>
      <QueryClientProvider client={client}>
        <AdminAuthProvider>
          <RouterProvider router={router} />
        </AdminAuthProvider>
      </QueryClientProvider>
    </ThemeProvider>,
  )
  return { router, user: userEvent.setup() }
}

describe('Public portfolio regression workflows', () => {
  it.each([
    ['/', /I build scalable Python backends/],
    ['/about', /Building deep expertise/],
    ['/engineering', /Architecture-first engineering/],
    ['/resume', /Bren Saud/],
    ['/architecture', /Architecture/i],
  ])('renders %s with navigation, content and a footer', async (path, heading) => {
    setup(path)
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeVisible()
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeVisible()
    expect(screen.getByRole('contentinfo')).toBeVisible()
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/v1/analytics/view'),
        expect.objectContaining({ credentials: 'omit' }),
      ),
    )
  })

  it('filters published projects via bookmarkable query parameters and displays an empty result', async () => {
    const { user, router } = setup('/work')
    const grid = await screen.findByRole('region', { name: 'Engineering case studies' })
    expect(await within(grid).findByRole('link', { name: project.title })).toHaveAttribute(
      'href',
      `/work/${project.slug}`,
    )
    await user.click(within(grid).getByRole('button', { name: 'DevOps' }))
    await waitFor(() => expect(router.state.location.search).toContain('category=DevOps'))
    await waitFor(() =>
      expect(within(grid).queryByRole('link', { name: project.title })).not.toBeInTheDocument(),
    )
    await user.click(within(grid).getByRole('button', { name: 'All' }))
    expect(await within(grid).findByRole('link', { name: project.title })).toBeVisible()
  })

  it('keeps public navigation usable when project loading fails', async () => {
    failedProjects = true
    setup('/work')
    const grid = screen.getByRole('region', { name: 'Engineering case studies' })
    expect(await within(grid).findByRole('button', { name: 'View all projects' })).toBeVisible()
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeVisible()
  })

  it('shows published project details and the existing case-study sections', async () => {
    setup(`/work/${project.slug}`)
    expect(
      await screen.findByRole('heading', { level: 1, name: /InterviewPilot AI/ }),
    ).toBeVisible()
    expect(screen.getByText(CASE_STUDIES[0]!.overview.what)).toBeVisible()
    expect(screen.getByRole('link', { name: /Back to (all projects|Work)/i })).toHaveAttribute(
      'href',
      '/work',
    )
  })

  it('shows a not-found state for an unpublished or nonexistent project', async () => {
    setup('/work/missing')
    expect(await screen.findByRole('heading', { name: 'Project not found' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Back to all projects' })).toHaveAttribute(
      'href',
      '/work',
    )
  })

  it('filters article lists and renders published Markdown detail', async () => {
    const { user, router } = setup('/writing')
    const grid = await screen.findByRole('region', { name: 'Engineering writing' })
    expect(await within(grid).findByRole('link', { name: article.title })).toBeVisible()
    await user.click(within(grid).getByRole('button', { name: 'DevOps' }))
    await waitFor(() =>
      expect(within(grid).queryByRole('link', { name: article.title })).not.toBeInTheDocument(),
    )
    await act(async () => router.navigate(`/writing/${article.slug}`))
    expect(await screen.findByRole('heading', { level: 1, name: article.title })).toBeVisible()
    expect(screen.getByText('Test the error paths.')).toBeVisible()
    expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      expect.stringContaining(`/writing/${article.slug}`),
    )
  })

  it('validates contact fields, submits a message and resets for another submission', async () => {
    const { user } = setup('/contact')
    const name = await screen.findByLabelText(/^Your name/)
    fireEvent.submit(name.closest('form')!)
    expect(screen.getByText('Name is required.')).toBeVisible()
    expect(name).toHaveFocus()
    fireEvent.change(name, { target: { value: 'Visitor' } })
    fireEvent.change(
      within(screen.getByRole('form', { name: 'Contact form' })).getByRole('textbox', {
        name: /^Email address/,
      }),
      { target: { value: 'visitor@example.com' } },
    )
    fireEvent.change(screen.getByLabelText(/^Subject/), { target: { value: 'Portfolio inquiry' } })
    fireEvent.change(screen.getByLabelText(/^Message/), {
      target: { value: 'I would like to discuss a backend project.' },
    })
    await user.click(screen.getByRole('button', { name: /Send message/i }))
    expect(await screen.findByRole('heading', { name: 'Message sent!' })).toBeVisible()
    expect(screen.getByText('REF-123')).toBeVisible()
    const request = fetchMock.mock.calls.find(([url]) =>
      String(url).endsWith('/api/v1/contact/messages'),
    )!
    expect(JSON.parse(String(request[1]?.body))).toEqual({
      name: 'Visitor',
      email: 'visitor@example.com',
      subject: 'Portfolio inquiry',
      message: 'I would like to discuss a backend project.',
    })
    await user.click(screen.getByRole('button', { name: 'Send another message' }))
    expect(screen.getByLabelText(/^Your name/)).toHaveValue('')
  })

  it('retains contact values after a server failure and supports retry', async () => {
    contactStatus = 503
    const { user } = setup('/contact')
    for (const [label, value] of [
      [/^Your name/, 'Visitor'],
      [/^Email/, 'visitor@example.com'],
      [/^Subject/, 'Inquiry'],
      [/^Message/, 'A message with sufficient content.'],
    ] as const) {
      fireEvent.change(
        within(screen.getByRole('form', { name: 'Contact form' })).getByRole('textbox', {
          name: label,
        }),
        { target: { value } },
      )
    }
    await user.click(screen.getByRole('button', { name: /Send message/i }))
    expect(await screen.findByRole('heading', { name: 'Something went wrong' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: /Try again/i }))
    expect(screen.getByLabelText(/^Your name/)).toHaveValue('Visitor')
    contactStatus = 201
    await user.click(screen.getByRole('button', { name: /Send message/i }))
    expect(await screen.findByRole('heading', { name: 'Message sent!' })).toBeVisible()
  })
})
