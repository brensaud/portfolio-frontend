/**
 * AdminAuthContext — global admin authentication state.
 *
 * State machine:
 *   loading       → checking session with GET /admin/api/auth/me on mount
 *   authenticated → /me returned a valid identity; admin object is populated
 *   unauthenticated → /me returned 401 or the user has logged out
 *
 * The context intentionally holds only what is safe to keep in JS memory:
 *   - email  (not a secret)
 *   - expiresAt (not a secret — it's already embedded in the JWT claims)
 *
 * The actual JWT never leaves the HTTPOnly cookie.  No token is stored here.
 *
 * Usage:
 *   const { admin, status, login, logout } = useAdminAuth()
 */

import { createContext, useContext } from 'react'
import { type LoginPayload } from '@/lib/admin-api'

// ─── Types ────────────────────────────────────────────────────────────────────

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

export interface AdminIdentity {
  email: string
  expiresAt: Date
}

export interface AdminAuthContextValue {
  /** Current authentication status. */
  status: AuthStatus
  /** Populated when status === 'authenticated'. */
  admin: AdminIdentity | null
  /**
   * Log in with email + password.
   * Throws AdminApiError on invalid credentials or rate-limit.
   * Throws AdminNetworkError on connection failure.
   * On success, updates status to 'authenticated'.
   */
  login: (payload: LoginPayload) => Promise<void>
  /**
   * Log out the current admin.
   * Clears cookies server-side and resets context to 'unauthenticated'.
   * Best-effort: always clears local state even if the network call fails.
   */
  logout: () => Promise<void>
}

// ─── Context ──────────────────────────────────────────────────────────────────

export const AdminAuthContext = createContext<AdminAuthContextValue | null>(null)

// ─── Hook ─────────────────────────────────────────────────────────────────────

/**
 * Access admin authentication state and actions.
 *
 * Must be called inside <AdminAuthProvider>.
 */
export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext)
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside <AdminAuthProvider>')
  }
  return ctx
}
