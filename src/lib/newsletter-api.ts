const BASE = import.meta.env.VITE_API_URL ?? ''

export interface SubscribeResponse {
  message: string
}

export async function subscribeNewsletter(
  email: string,
  source?: string,
): Promise<SubscribeResponse> {
  const res = await fetch(`${BASE}/api/v1/newsletter/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, source }),
  })
  if (!res.ok) {
    let detail = 'Subscription failed. Please try again.'
    try {
      const body = (await res.json()) as { detail?: string }
      if (typeof body.detail === 'string') detail = body.detail
    } catch {
      /* ignore */
    }
    throw new Error(detail)
  }
  return res.json() as Promise<SubscribeResponse>
}
