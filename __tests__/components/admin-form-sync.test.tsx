import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ArticleFormDialog } from '@/features/admin/articles/article-form-dialog'
import { AvailabilityForm } from '@/features/admin/availability/availability-form'
import { AdminSettingsPage } from '@/pages/admin/admin-settings-page'
import {
  type AdminArticleDetail,
  type AdminAvailabilityOut,
  type AdminProfileOut,
} from '@/lib/admin-api'

const state = vi.hoisted(() => ({
  article: undefined as AdminArticleDetail | undefined,
  profile: undefined as AdminProfileOut | undefined,
  create: vi.fn(),
  update: vi.fn(),
  saveProfile: vi.fn(),
}))

vi.mock('@/features/admin/articles/use-admin-articles', () => ({
  useAdminArticle: (id: string | null) => ({
    data: id ? state.article : undefined,
    isLoading: id !== null && state.article === undefined,
  }),
  useCreateArticle: () => ({ mutate: state.create, isPending: false }),
  useUpdateArticle: () => ({ mutate: state.update, isPending: false }),
}))
vi.mock('@/features/admin/settings/use-admin-settings', () => ({
  useAdminProfile: () => ({ data: state.profile, isLoading: false, isError: false }),
  useUpdateProfile: () => ({ mutate: state.saveProfile, isPending: false }),
  useChangePassword: () => ({ mutate: vi.fn(), isPending: false }),
}))

const article: AdminArticleDetail = {
  id: 'article-1',
  slug: 'saved-article',
  title: 'Saved article',
  category: 'Backend',
  summary: 'Saved summary',
  body: null,
  tags: ['Python', 'SQL'],
  featured: true,
  status: 'draft',
  reading_time_minutes: null,
  published_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}
const availability: AdminAvailabilityOut = {
  id: 1,
  status: 'available',
  available_from: null,
  message: 'Available now',
  notice_period_weeks: null,
  updated_at: '2026-01-01T00:00:00Z',
}
const profile: AdminProfileOut = {
  name: 'Admin',
  role: 'Engineer',
  tagline: 'Building useful software',
  bio: null,
  github: null,
  linkedin: null,
  email: null,
  twitter_handle: null,
}

beforeEach(() => {
  vi.clearAllMocks()
  state.article = undefined
  state.profile = profile
})

describe('Existing form synchronization', () => {
  it('loads article data, preserves edits on ordinary rerenders, and resets on refreshed data', () => {
    const onClose = vi.fn()
    const { rerender } = render(<ArticleFormDialog articleId={article.id} onClose={onClose} />)
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
    state.article = article
    rerender(<ArticleFormDialog articleId={article.id} onClose={onClose} />)
    const title = screen.getByLabelText(/Title/)
    expect(title).toHaveValue('Saved article')
    expect(screen.getByLabelText(/Body/)).toHaveValue('')
    fireEvent.change(title, { target: { value: 'Local edit' } })
    rerender(<ArticleFormDialog articleId={article.id} onClose={onClose} />)
    expect(title).toHaveValue('Local edit')
    state.article = {
      ...article,
      title: 'Refreshed article',
      body: 'Body',
      tags: [],
      featured: false,
    }
    rerender(<ArticleFormDialog articleId={article.id} onClose={onClose} />)
    expect(title).toHaveValue('Refreshed article')
    expect(screen.getByLabelText(/Tags/)).toHaveValue('')
    expect(screen.getByRole('checkbox')).not.toBeChecked()
    fireEvent.submit(title.closest('form')!)
    expect(state.update).toHaveBeenCalledWith(
      {
        id: article.id,
        payload: {
          title: 'Refreshed article',
          category: 'Backend',
          summary: 'Saved summary',
          body: 'Body',
          tags: [],
          featured: false,
        },
      },
      { onSuccess: onClose },
    )
  })

  it('resets article create mode and preserves required-field validation and nullable payloads', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    state.article = article
    const { rerender } = render(<ArticleFormDialog articleId={article.id} onClose={onClose} />)
    rerender(<ArticleFormDialog articleId="new" onClose={onClose} />)
    expect(screen.getByLabelText(/Title/)).toHaveValue('')
    expect(screen.getByRole('checkbox')).not.toBeChecked()
    await user.click(screen.getByRole('button', { name: 'Create draft' }))
    expect(state.create).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText(/Title/), { target: { value: 'Draft' } })
    fireEvent.change(screen.getByLabelText(/Category/), { target: { value: 'AI' } })
    fireEvent.change(screen.getByLabelText(/Summary/), { target: { value: 'Summary' } })
    fireEvent.change(screen.getByLabelText(/Tags/), { target: { value: ' Python, , SQL ' } })
    await user.click(screen.getByRole('button', { name: 'Create draft' }))
    expect(state.create).toHaveBeenCalledWith(
      {
        title: 'Draft',
        category: 'AI',
        summary: 'Summary',
        body: null,
        tags: ['Python', 'SQL'],
        featured: false,
      },
      { onSuccess: onClose },
    )
    rerender(<ArticleFormDialog articleId={null} onClose={onClose} />)
    rerender(<ArticleFormDialog articleId="new" onClose={onClose} />)
    expect(screen.getByLabelText(/Title/)).toHaveValue('')
  })

  it('retains availability edits until refreshed input arrives, including nullable resets', () => {
    const save = vi.fn()
    const { rerender } = render(
      <AvailabilityForm initial={availability} onSave={save} isSaving={false} />,
    )
    const message = screen.getByLabelText(/Message/)
    fireEvent.change(message, { target: { value: 'Local message' } })
    rerender(<AvailabilityForm initial={availability} onSave={save} isSaving />)
    expect(message).toHaveValue('Local message')
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
    const refreshed: AdminAvailabilityOut = {
      ...availability,
      status: 'limited',
      available_from: '2026-10-01',
      message: null,
      notice_period_weeks: 2,
    }
    rerender(<AvailabilityForm initial={refreshed} onSave={save} isSaving={false} />)
    expect(message).toHaveValue('')
    expect(screen.getByRole('combobox')).toHaveTextContent('Limited')
    expect(screen.getByLabelText(/Available From/)).toHaveValue('2026-10-01')
    expect(screen.getByLabelText(/Notice Period/)).toHaveValue(2)
    fireEvent.submit(message.closest('form')!)
    expect(save).toHaveBeenCalledWith({
      status: 'limited',
      available_from: '2026-10-01',
      message: null,
      notice_period_weeks: 2,
    })
  })

  it('retains profile edits on rerender and accepts refreshed required and nullable fields', () => {
    const { rerender } = render(<AdminSettingsPage />)
    const name = screen.getByLabelText(/^Name/)
    fireEvent.change(name, { target: { value: 'Local name' } })
    rerender(<AdminSettingsPage />)
    expect(name).toHaveValue('Local name')
    state.profile = { ...profile, name: 'Refreshed name', bio: 'A biography' }
    rerender(<AdminSettingsPage />)
    expect(name).toHaveValue('Refreshed name')
    expect(screen.getByLabelText(/^Bio/)).toHaveValue('A biography')
    expect(screen.getByLabelText('GitHub URL')).toHaveValue('')
    fireEvent.submit(name.closest('form')!)
    expect(state.saveProfile).toHaveBeenCalledWith(state.profile)
    state.profile = { ...state.profile, bio: null }
    rerender(<AdminSettingsPage />)
    expect(screen.getByLabelText(/^Bio/)).toHaveValue('')
  })
})
