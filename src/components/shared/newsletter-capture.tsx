import { useState } from 'react'
import { toast } from 'sonner'
import { subscribeNewsletter } from '@/lib/newsletter-api'

interface NewsletterCaptureProps {
  source?: string
  className?: string
}

export function NewsletterCapture({ source = 'footer', className }: NewsletterCaptureProps) {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    setLoading(true)
    try {
      await subscribeNewsletter(email.trim(), source)
      setDone(true)
      setEmail('')
      toast.success('Check your inbox to confirm your subscription.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Subscription failed.')
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <p className={className}>
        Thanks! Check your inbox to confirm your subscription.
      </p>
    )
  }

  return (
    <form onSubmit={handleSubmit} className={className}>
      <label htmlFor="newsletter-email" className="sr-only">
        Email address
      </label>
      <div className="flex gap-2">
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          disabled={loading}
          className="flex-1 min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={loading || !email.trim()}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Subscribing…' : 'Subscribe'}
        </button>
      </div>
    </form>
  )
}
