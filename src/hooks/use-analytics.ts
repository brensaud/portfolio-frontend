/**
 * useAnalytics — fires POST /api/v1/analytics/view on every route change.
 *
 * Session ID is a random UUID stored in sessionStorage (cleared on tab close).
 * The hook is designed to be mounted once at the router level.
 */

import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { config } from '@/config'

const SESSION_KEY = 'portfolio_session_id'

function getSessionId(): string {
  let id = sessionStorage.getItem(SESSION_KEY)
  if (!id) {
    id = crypto.randomUUID()
    sessionStorage.setItem(SESSION_KEY, id)
  }
  return id
}

export function useAnalytics() {
  const location = useLocation()

  useEffect(() => {
    const sessionId = getSessionId()
    const payload = {
      path: location.pathname,
      referrer: document.referrer || undefined,
      session_id: sessionId,
    }

    // Fire-and-forget — analytics failures must never affect the user experience
    fetch(`${config.apiBase}/api/v1/analytics/view`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      credentials: 'omit',
    }).catch(() => {
      // silent — analytics is non-critical
    })
  }, [location.pathname])
}
