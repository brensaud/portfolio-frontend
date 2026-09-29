import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminAuthProvider } from '@/features/admin/auth/admin-auth-provider'
import { useAdminAuth } from '@/features/admin/auth/admin-auth-context'
import * as api from '@/lib/admin-api'

vi.mock('@/lib/admin-api', async (original) => ({
  ...(await original<typeof api>()),
  adminMe: vi.fn(),
  adminLogin: vi.fn(),
  adminLogout: vi.fn(),
}))

const identity = { email: 'admin@example.com', expires_at: '2026-10-01T00:00:00Z' }

beforeEach(() => vi.resetAllMocks())

describe('Admin auth provider boundary', () => {
  it('keeps routes loading until the existing session check completes', async () => {
    let resolve!: (value: typeof identity) => void
    vi.mocked(api.adminMe).mockReturnValue(
      new Promise((done) => {
        resolve = done
      }),
    )
    const { result } = renderHook(useAdminAuth, { wrapper: AdminAuthProvider })
    expect(result.current.status).toBe('loading')
    await act(async () => resolve(identity))
    expect(result.current.status).toBe('authenticated')
    expect(result.current.admin).toEqual({
      email: identity.email,
      expiresAt: new Date(identity.expires_at),
    })
  })

  it('logs in and clears local identity even when logout fails', async () => {
    vi.mocked(api.adminMe).mockResolvedValue(null)
    vi.mocked(api.adminLogin).mockResolvedValue(identity)
    vi.mocked(api.adminLogout).mockRejectedValue(new Error('Offline'))
    const { result } = renderHook(useAdminAuth, { wrapper: AdminAuthProvider })
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'))
    const payload = { email: identity.email, password: 'test-password' }
    await act(async () => result.current.login(payload))
    expect(api.adminLogin).toHaveBeenCalledWith(payload)
    expect(result.current.status).toBe('authenticated')
    await act(async () => {
      await expect(result.current.logout()).rejects.toThrow('Offline')
    })
    expect(result.current.status).toBe('unauthenticated')
    expect(result.current.admin).toBeNull()
  })

  it('keeps failed session checks and rejected logins unauthenticated', async () => {
    vi.mocked(api.adminMe).mockRejectedValue(new Error('Offline'))
    vi.mocked(api.adminLogin).mockRejectedValue(new Error('Invalid credentials'))
    const { result } = renderHook(useAdminAuth, { wrapper: AdminAuthProvider })
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'))
    await act(async () => {
      await expect(
        result.current.login({ email: identity.email, password: 'wrong' }),
      ).rejects.toThrow('Invalid credentials')
    })
    expect(result.current.admin).toBeNull()
    expect(result.current.status).toBe('unauthenticated')
  })
})
