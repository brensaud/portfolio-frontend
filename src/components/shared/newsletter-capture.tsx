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
    return <p className={className}>Thanks! Check your inbox to confirm your subscription.</p>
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
          className="border-input placeholder:text-muted-foreground focus-visible:ring-ring min-w-0 flex-1 rounded-md border bg-background px-3 py-2 text-sm shadow-sm focus-visible:ring-1 focus-visible:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={loading || !email.trim()}
          className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-md px-4 py-2 text-sm font-medium shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? 'Subscribing…' : 'Subscribe'}
        </button>
      </div>
    </form>
  )
}
