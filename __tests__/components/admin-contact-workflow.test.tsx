import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactElement } from 'react'
import * as api from '@/lib/admin-api'
import { ContactMessageDetail } from '@/features/admin/contact-messages/contact-message-detail'
import { AdminContactMessagesPage } from '@/pages/admin/admin-contact-messages-page'
import { contactMessagesKey } from '@/features/admin/contact-messages/use-contact-messages'

vi.mock('@/lib/admin-api', async (original) => ({
  ...(await original<typeof api>()),
  adminGetContactMessages: vi.fn(),
  adminGetContactMessage: vi.fn(),
  adminMarkUnread: vi.fn(),
  adminArchiveMessage: vi.fn(),
  adminDeleteMessage: vi.fn(),
}))

const message: api.AdminContactMessageDetail = {
  id: 'message-1',
  name: 'Jane',
  email: 'jane@example.com',
  subject: 'Hiring inquiry',
  message: '<script>alert("untrusted")</script>',
  status: 'read',
  ip_address: null,
  user_agent: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

function setup(element: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const user = userEvent.setup()
  render(<QueryClientProvider client={client}>{element}</QueryClientProvider>)
  return { client, user }
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(api.adminGetContactMessage).mockResolvedValue(message)
  vi.mocked(api.adminMarkUnread).mockResolvedValue({ ...message, status: 'unread' })
  vi.mocked(api.adminArchiveMessage).mockResolvedValue({ ...message, status: 'archived' })
  vi.mocked(api.adminDeleteMessage).mockResolvedValue(undefined)
  vi.mocked(api.adminGetContactMessages).mockResolvedValue({
    items: [message],
    total: 1,
    pages: 1,
    page: 1,
    page_size: 20,
  })
})

describe('Contact message workflow', () => {
  it('shows a detail error and successfully retries', async () => {
    vi.mocked(api.adminGetContactMessage).mockRejectedValueOnce(new Error('offline'))
    const { user } = setup(<ContactMessageDetail messageId={message.id} onClose={vi.fn()} />)
    await screen.findByText('Failed to load message.')
    expect(screen.queryByRole('button', { name: 'Delete message' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    await screen.findByText(message.subject)
  })

  it('archives the message and closes the detail', async () => {
    const onClose = vi.fn()
    const { user } = setup(<ContactMessageDetail messageId={message.id} onClose={onClose} />)
    await user.click(await screen.findByRole('button', { name: 'Archive' }))
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
    expect(vi.mocked(api.adminArchiveMessage).mock.calls[0]?.[0]).toBe(message.id)
  })

  it('keeps an explicitly unread message unread without refetching the detail', async () => {
    const { user, client } = setup(
      <ContactMessageDetail messageId={message.id} onClose={vi.fn()} />,
    )
    await user.click(await screen.findByRole('button', { name: 'Mark unread' }))
    await screen.findByText('Unread')
    expect(client.getQueryData(['admin', 'contact-messages', message.id])).toMatchObject({
      status: 'unread',
    })
    expect(api.adminGetContactMessage).toHaveBeenCalledTimes(1)
    expect(screen.getByText(message.message)).toBeInTheDocument()
    expect(document.querySelector('script')).toBeNull()
  })

  it('invalidates the message list when a detail is opened', async () => {
    const { client } = setup(<ContactMessageDetail messageId={message.id} onClose={vi.fn()} />)
    const key = contactMessagesKey({ page: 1 })
    client.setQueryData(key, { items: [] })
    await screen.findByText(message.subject)
    expect(client.getQueryState(key)?.isInvalidated).toBe(true)
  })

  it('requires confirmation, supports cancellation, and closes after deletion', async () => {
    const onClose = vi.fn()
    const { user } = setup(<ContactMessageDetail messageId={message.id} onClose={onClose} />)
    await user.click(await screen.findByRole('button', { name: 'Delete message' }))
    expect(api.adminDeleteMessage).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(api.adminDeleteMessage).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Delete message' }))
    await user.click(screen.getByRole('button', { name: 'Delete permanently' }))
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
    expect(vi.mocked(api.adminDeleteMessage).mock.calls[0]?.[0]).toBe(message.id)
  })

  it('keeps the confirmation open after a failed deletion for retry', async () => {
    vi.mocked(api.adminDeleteMessage).mockRejectedValue(new Error('offline'))
    const onClose = vi.fn()
    const { user } = setup(<ContactMessageDetail messageId={message.id} onClose={onClose} />)
    await user.click(await screen.findByRole('button', { name: 'Delete message' }))
    await user.click(screen.getByRole('button', { name: 'Delete permanently' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Delete permanently' })).toBeEnabled(),
    )
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'Delete message?' })).toBeInTheDocument()
  })

  it('shows a recoverable list error without claiming the inbox is empty', async () => {
    vi.mocked(api.adminGetContactMessages).mockRejectedValueOnce(new Error('offline'))
    const { user } = setup(<AdminContactMessagesPage />)
    await screen.findByRole('alert')
    expect(screen.queryByText('No messages found.')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    await screen.findByText(message.subject)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('returns to the previous page after deleting the last item on the final page', async () => {
    let deleted = false
    vi.mocked(api.adminGetContactMessages).mockImplementation(async (query = {}) => ({
      items: query.page === 2 && deleted ? [] : [message],
      total: deleted ? 20 : 21,
      pages: deleted ? 1 : 2,
      page: query.page ?? 1,
      page_size: 20,
    }))
    vi.mocked(api.adminDeleteMessage).mockImplementation(async () => {
      deleted = true
    })
    const { user } = setup(<AdminContactMessagesPage />)
    await user.click(await screen.findByRole('button', { name: 'Next page' }))
    await screen.findByText('Page 2 of 2')
    const table = screen.getByRole('table')
    await waitFor(() => expect(within(table).getByRole('button', { name: /Delete/ })).toBeEnabled())
    await user.click(within(table).getByRole('button', { name: /Delete/ }))
    await user.click(screen.getByRole('button', { name: 'Delete permanently' }))
    await waitFor(() =>
      expect(api.adminGetContactMessages).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1 }),
      ),
    )
    await waitFor(() => expect(screen.queryByText('No messages found.')).not.toBeInTheDocument())
  })
})
