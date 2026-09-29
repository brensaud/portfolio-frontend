import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  adminLogin,
  adminLogout,
  adminMe,
  type AdminInfo,
  type LoginPayload,
} from '@/lib/admin-api'
import {
  AdminAuthContext,
  type AdminAuthContextValue,
  type AdminIdentity,
  type AuthStatus,
} from './admin-auth-context'

function toIdentity(info: AdminInfo): AdminIdentity {
  return { email: info.email, expiresAt: new Date(info.expires_at) }
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [admin, setAdmin] = useState<AdminIdentity | null>(null)

  // Check the session before protected routes render.
  useEffect(() => {
    let cancelled = false

    adminMe()
      .then((info) => {
        if (cancelled) return
        if (info) {
          setAdmin(toIdentity(info))
          setStatus('authenticated')
        } else {
          setStatus('unauthenticated')
        }
      })
      .catch(() => {
        if (!cancelled) setStatus('unauthenticated')
      })

    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (payload: LoginPayload) => {
    const info = await adminLogin(payload)
    setAdmin(toIdentity(info))
    setStatus('authenticated')
  }, [])

  const logout = useCallback(async () => {
    try {
      await adminLogout()
    } finally {
      // Clear local state even if logout fails; the access cookie expires normally.
      setAdmin(null)
      setStatus('unauthenticated')
    }
  }, [])

  const value = useMemo<AdminAuthContextValue>(
    () => ({ status, admin, login, logout }),
    [status, admin, login, logout],
  )

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}
