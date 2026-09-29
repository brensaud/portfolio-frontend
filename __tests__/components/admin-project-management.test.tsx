import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { transferableAbortController } from 'node:util'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '@/lib/admin-api'
import { AdminProjectsPage } from '@/pages/admin/admin-projects-page'
import { AdminProjectEditorPage } from '@/pages/admin/admin-project-editor-page'
import { RequireAdmin } from '@/features/admin/shared/require-admin'

const auth = vi.hoisted(() => ({ status: 'authenticated' }))
vi.mock('@/features/admin/auth/admin-auth-context', () => ({ useAdminAuth: () => auth }))
vi.mock('@/lib/admin-api', async (original) => ({
  ...(await original<typeof api>()),
  adminGetProjects: vi.fn(),
  adminGetProject: vi.fn(),
  adminCreateProject: vi.fn(),
  adminUpdateProject: vi.fn(),
  adminPublishProject: vi.fn(),
  adminUnpublishProject: vi.fn(),
  adminArchiveProject: vi.fn(),
  adminDeleteProject: vi.fn(),
  adminFeatureProject: vi.fn(),
  adminReorderProjects: vi.fn(),
}))

const project: api.AdminProjectDetail = {
  id: 'project-1',
  slug: 'test-project',
  title: 'Test project',
  subtitle: 'Subtitle',
  description: 'A useful project.',
  category: 'Backend',
  status: 'draft',
  tech_stack: ['Python'],
  is_featured: false,
  display_order: 0,
  links: [],
  thumbnail_url: 'https://example.com/image.png',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

function setup(path = '/admin/projects', cached?: api.AdminProjectDetail) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  if (cached) client.setQueryData(['admin', 'projects', cached.id], cached)
  const router = createMemoryRouter(
    [
      { path: '/admin/login', element: <h1>Login</h1> },
      {
        path: '/admin',
        element: (
          <RequireAdmin>
            <Outlet />
          </RequireAdmin>
        ),
        children: [
          { path: 'projects', element: <AdminProjectsPage /> },
          { path: 'projects/new', element: <AdminProjectEditorPage /> },
          { path: 'projects/:projectId/edit', element: <AdminProjectEditorPage /> },
        ],
      },
    ],
    { initialEntries: [path] },
  )
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { client, router, user: userEvent.setup() }
}

beforeEach(() => {
  vi.resetAllMocks()
  // React Router's Node Request needs a Node AbortSignal, not jsdom's realm.
  vi.stubGlobal('AbortController', function () {
    return transferableAbortController()
  })
  for (const method of [
    'hasPointerCapture',
    'setPointerCapture',
    'releasePointerCapture',
    'scrollIntoView',
  ]) {
    Object.defineProperty(HTMLElement.prototype, method, {
      configurable: true,
      value: vi.fn(() => false),
    })
  }
  auth.status = 'authenticated'
  vi.mocked(api.adminGetProjects).mockResolvedValue({
    items: [project],
    total: 1,
    page: 1,
    page_size: 20,
    pages: 1,
  })
  vi.mocked(api.adminGetProject).mockResolvedValue(project)
  vi.mocked(api.adminCreateProject).mockResolvedValue(project)
  vi.mocked(api.adminUpdateProject).mockResolvedValue(project)
  vi.mocked(api.adminPublishProject).mockResolvedValue({ ...project, status: 'published' })
  vi.mocked(api.adminUnpublishProject).mockResolvedValue(project)
  vi.mocked(api.adminArchiveProject).mockResolvedValue({ ...project, status: 'archived' })
  vi.mocked(api.adminDeleteProject).mockResolvedValue(undefined)
})

afterEach(() => vi.unstubAllGlobals())

describe('Project management routes and listing', () => {
  it.each(['/admin/projects', '/admin/projects/new', '/admin/projects/project-1/edit'])(
    'protects %s',
    async (path) => {
      auth.status = 'unauthenticated'
      setup(path)
      await screen.findByRole('heading', { name: 'Login' })
      expect(api.adminGetProjects).not.toHaveBeenCalled()
      expect(api.adminGetProject).not.toHaveBeenCalled()
    },
  )

  it('shows the list and sends search, status, and sorting parameters', async () => {
    const { user } = setup()
    await screen.findByRole('link', { name: project.title })
    await user.type(screen.getByRole('searchbox', { name: 'Search projects' }), 'API')
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Sort projects' }),
      'created_at_desc',
    )
    await user.click(screen.getByRole('combobox', { name: 'Filter by status' }))
    await user.click(screen.getByRole('option', { name: 'Published' }))
    await waitFor(() =>
      expect(api.adminGetProjects).toHaveBeenLastCalledWith(
        expect.objectContaining({
          search: 'API',
          status: 'published',
          sort: 'created_at_desc',
          page: 1,
        }),
      ),
    )
  })

  it('supports empty and loading states', async () => {
    vi.mocked(api.adminGetProjects).mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      page_size: 20,
      pages: 0,
    })
    setup()
    expect(screen.getByRole('table').parentElement).toHaveAttribute('aria-busy', 'true')
    await screen.findByText('No projects found.')
    expect(screen.getByRole('link', { name: 'New project' })).toBeInTheDocument()
  })

  it('recovers from a list error without showing a false empty state', async () => {
    vi.mocked(api.adminGetProjects).mockRejectedValueOnce(new Error('offline'))
    const { user } = setup()
    await screen.findByRole('alert')
    expect(screen.queryByText('No projects found.')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    await screen.findByRole('link', { name: project.title })
  })

  it('publishes and invalidates public project queries', async () => {
    const { user, client } = setup()
    client.setQueryData(['projects'], { items: [] })
    await user.click(await screen.findByRole('button', { name: `Publish ${project.title}` }))
    await waitFor(() => expect(api.adminPublishProject).toHaveBeenCalled())
    await waitFor(() => expect(client.getQueryState(['projects'])?.isInvalidated).toBe(true))
  })

  it.each(['unpublish', 'archive'] as const)(
    'confirms %s before taking a project offline',
    async (action) => {
      vi.mocked(api.adminGetProjects).mockResolvedValue({
        items: [{ ...project, status: 'published' }],
        total: 1,
        page: 1,
        page_size: 20,
        pages: 1,
      })
      const { user } = setup()
      const label = action === 'archive' ? 'Archive' : 'Unpublish'
      const mutation = action === 'archive' ? api.adminArchiveProject : api.adminUnpublishProject
      await user.click(await screen.findByRole('button', { name: `${label} ${project.title}` }))
      expect(mutation).not.toHaveBeenCalled()
      await user.click(screen.getByRole('button', { name: 'Cancel' }))
      expect(mutation).not.toHaveBeenCalled()
      await user.click(screen.getByRole('button', { name: `${label} ${project.title}` }))
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: label }))
      await waitFor(() => expect(mutation).toHaveBeenCalled())
    },
  )

  it('restores archived projects to draft', async () => {
    vi.mocked(api.adminGetProjects).mockResolvedValue({
      items: [{ ...project, status: 'archived' }],
      total: 1,
      page: 1,
      page_size: 20,
      pages: 1,
    })
    const { user } = setup()
    await user.click(
      await screen.findByRole('button', { name: `Restore ${project.title} to draft` }),
    )
    await waitFor(() => expect(api.adminUnpublishProject).toHaveBeenCalled())
    expect(api.adminPublishProject).not.toHaveBeenCalled()
  })

  it('keeps a failed deletion open and permits a confirmed retry', async () => {
    vi.mocked(api.adminDeleteProject).mockRejectedValueOnce(new Error('offline'))
    const { user } = setup()
    await user.click(await screen.findByRole('button', { name: `Delete ${project.title}` }))
    expect(api.adminDeleteProject).not.toHaveBeenCalled()
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }))
    await waitFor(() =>
      expect(
        within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }),
      ).toBeEnabled(),
    )
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(api.adminDeleteProject).toHaveBeenCalledTimes(2)
  })

  it('recovers pagination after deleting the final item', async () => {
    let deleted = false
    vi.mocked(api.adminGetProjects).mockImplementation(async (query) => ({
      items: query?.page === 2 && deleted ? [] : [project],
      total: deleted ? 20 : 21,
      page: query?.page ?? 1,
      page_size: 20,
      pages: deleted ? 1 : 2,
    }))
    vi.mocked(api.adminDeleteProject).mockImplementation(async () => {
      deleted = true
    })
    const { user } = setup()
    await user.click(await screen.findByRole('button', { name: 'Next page' }))
    await screen.findByText('Page 2 of 2')
    await waitFor(() =>
      expect(screen.getByRole('button', { name: `Delete ${project.title}` })).toBeEnabled(),
    )
    await user.click(screen.getByRole('button', { name: `Delete ${project.title}` }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }))
    await waitFor(() =>
      expect(api.adminGetProjects).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 })),
    )
  })
})

describe('Project create/edit workflow', () => {
  it('waits for fresh detail before initializing a cached editor', async () => {
    let resolve!: (value: api.AdminProjectDetail) => void
    vi.mocked(api.adminGetProject).mockReturnValueOnce(
      new Promise((done) => {
        resolve = done
      }),
    )
    setup('/admin/projects/project-1/edit', { ...project, title: 'Stale cached title' })
    expect(screen.getByText('Loading project…')).toBeInTheDocument()
    expect(screen.queryByLabelText('Title')).not.toBeInTheDocument()
    await act(async () => resolve({ ...project, title: 'Fresh server title' }))
    await screen.findByDisplayValue('Fresh server title')
  })

  it('sends only one mutation for repeated submissions before rerender', async () => {
    let resolve!: (value: api.AdminProjectDetail) => void
    vi.mocked(api.adminUpdateProject).mockReturnValueOnce(
      new Promise((done) => {
        resolve = done
      }),
    )
    const { user } = setup('/admin/projects/project-1/edit')
    await screen.findByDisplayValue(project.title)
    await user.type(screen.getByLabelText('Title'), ' changed')
    const form = screen.getByRole('button', { name: 'Save changes' }).closest('form')!
    act(() => {
      fireEvent.submit(form)
      fireEvent.submit(form)
    })
    await waitFor(() => expect(api.adminUpdateProject).toHaveBeenCalledTimes(1))
    expect(screen.getByLabelText('Title')).toBeDisabled()
    await act(async () => resolve({ ...project, title: 'Test project changed' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled())
  })

  it('creates a validated draft and navigates to its editor', async () => {
    const { user, router } = setup('/admin/projects/new')
    await user.type(screen.getByLabelText('Title'), 'New API')
    await user.type(screen.getByLabelText('Description'), 'Project description')
    await user.type(screen.getByLabelText('Category'), 'Backend')
    await user.type(screen.getByLabelText('Tech stack (comma-separated)'), 'Python, FastAPI')
    await user.click(screen.getByRole('button', { name: 'Add link' }))
    await user.type(screen.getByLabelText('Link 1 label'), 'Repository')
    await user.type(screen.getByLabelText('Link 1 URL'), 'https://github.com/example/repo')
    await user.click(screen.getByRole('button', { name: 'Create draft' }))
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/admin/projects/project-1/edit'),
    )
    await screen.findByText('URL: /work/test-project')
    await screen.findByDisplayValue(project.title)
    expect(vi.mocked(api.adminCreateProject).mock.calls[0]?.[0]).toMatchObject({
      title: 'New API',
      tech_stack: ['Python', 'FastAPI'],
      subtitle: null,
      links: [{ label: 'Repository', href: 'https://github.com/example/repo', type: 'github' }],
    })
    expect(api.adminPublishProject).not.toHaveBeenCalled()
  })

  it('validates empty fields and unsafe links without submitting', async () => {
    const { user } = setup('/admin/projects/new')
    await user.click(screen.getByRole('button', { name: 'Create draft' }))
    await screen.findByRole('alert')
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true')
    await user.type(screen.getByLabelText('Title'), 'API')
    await user.type(screen.getByLabelText('Description'), 'Description')
    await user.type(screen.getByLabelText('Category'), 'Backend')
    await user.type(screen.getByLabelText('Thumbnail URL (optional)'), 'javascript:alert(1)')
    await user.click(screen.getByRole('button', { name: 'Create draft' }))
    expect(screen.getByLabelText('Thumbnail URL (optional)')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(api.adminCreateProject).not.toHaveBeenCalled()
  })

  it('preserves existing values and explicitly clears optional fields on edit', async () => {
    const { user } = setup('/admin/projects/project-1/edit')
    await screen.findByDisplayValue(project.title)
    await user.clear(screen.getByLabelText('Subtitle (optional)'))
    await user.clear(screen.getByLabelText('Thumbnail URL (optional)'))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(api.adminUpdateProject).toHaveBeenCalled())
    expect(vi.mocked(api.adminUpdateProject).mock.calls[0]?.[1]).toMatchObject({
      title: project.title,
      subtitle: null,
      thumbnail_url: null,
      tech_stack: ['Python'],
    })
    expect(screen.getByText('URL: /work/test-project')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled())
  })

  it('preserves form input after a failed save and retries', async () => {
    vi.mocked(api.adminUpdateProject).mockRejectedValueOnce(
      new api.AdminApiError(409, 'Please retry saving.'),
    )
    const { user } = setup('/admin/projects/project-1/edit')
    await screen.findByDisplayValue(project.title)
    await user.type(screen.getByLabelText('Title'), ' updated')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await screen.findByRole('alert')
    expect(screen.getByLabelText('Title')).toHaveValue('Test project updated')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    expect(api.adminUpdateProject).toHaveBeenCalledTimes(2)
  })

  it('blocks navigation with unsaved changes and permits cancel or discard', async () => {
    const { user, router } = setup('/admin/projects/new')
    await user.type(screen.getByLabelText('Title'), 'Unsaved')
    await user.click(screen.getByRole('button', { name: 'Back to projects' }))
    await screen.findByRole('dialog')
    expect(router.state.location.pathname).toBe('/admin/projects/new')
    await user.click(screen.getByRole('button', { name: 'Keep editing' }))
    expect(screen.getByLabelText('Title')).toHaveValue('Unsaved')
    await user.click(screen.getByRole('button', { name: 'Back to projects' }))
    await user.click(screen.getByRole('button', { name: 'Discard changes' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/projects'))
  })

  it('retries a failed detail request', async () => {
    vi.mocked(api.adminGetProject).mockRejectedValueOnce(new Error('offline'))
    const { user } = setup('/admin/projects/project-1/edit')
    await screen.findByRole('alert')
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    await screen.findByDisplayValue(project.title)
  })
})
