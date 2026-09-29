import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { type AdminAvailabilityOut, type AvailabilityUpdatePayload } from '@/lib/admin-api'

interface AvailabilityFormProps {
  initial: AdminAvailabilityOut
  onSave: (payload: AvailabilityUpdatePayload) => void
  isSaving: boolean
}

export function AvailabilityForm({ initial, onSave, isSaving }: AvailabilityFormProps) {
  const [status, setStatus] = useState(initial.status)
  const [availableFrom, setAvailableFrom] = useState(initial.available_from ?? '')
  const [message, setMessage] = useState(initial.message ?? '')
  const [noticePeriod, setNoticePeriod] = useState<string>(
    initial.notice_period_weeks != null ? String(initial.notice_period_weeks) : '',
  )

  const [previousInitial, setPreviousInitial] = useState(initial)
  // Reset before rendering children when the parent supplies refreshed data.
  if (initial !== previousInitial) {
    setPreviousInitial(initial)
    setStatus(initial.status)
    setAvailableFrom(initial.available_from ?? '')
    setMessage(initial.message ?? '')
    setNoticePeriod(initial.notice_period_weeks != null ? String(initial.notice_period_weeks) : '')
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const payload: AvailabilityUpdatePayload = {
      status: status as AvailabilityUpdatePayload['status'],
      available_from: availableFrom || null,
      message: message || null,
      notice_period_weeks: noticePeriod ? Number(noticePeriod) : null,
    }
    onSave(payload)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Status */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-text-primary" htmlFor="av-status">
          Availability Status
        </label>
        <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
          <SelectTrigger id="av-status" aria-label="Availability status" className="w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="available">Available</SelectItem>
            <SelectItem value="limited">Limited</SelectItem>
            <SelectItem value="unavailable">Unavailable</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-xs text-text-tertiary">
          Displayed in the hero and contact sections of the site.
        </p>
      </div>

      {/* Available from */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-text-primary" htmlFor="av-from">
          Available From <span className="font-normal text-text-tertiary">(optional)</span>
        </label>
        <input
          id="av-from"
          type="date"
          value={availableFrom}
          onChange={(e) => setAvailableFrom(e.target.value)}
          className="flex h-9 w-52 rounded-md border border-border bg-surface px-3 py-1 text-sm text-text-primary focus:ring-2 focus:ring-accent focus:outline-none"
        />
      </div>

      {/* Message */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-text-primary" htmlFor="av-message">
          Message <span className="font-normal text-text-tertiary">(optional, max 500 chars)</span>
        </label>
        <textarea
          id="av-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="e.g. Open to contract or full-time roles starting Q3."
          className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-tertiary focus:ring-2 focus:ring-accent focus:outline-none"
        />
        <p className="text-xs text-text-tertiary">{message.length}/500</p>
      </div>

      {/* Notice period */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-text-primary" htmlFor="av-notice">
          Notice Period (weeks){' '}
          <span className="font-normal text-text-tertiary">(optional, 1–52)</span>
        </label>
        <input
          id="av-notice"
          type="number"
          min={1}
          max={52}
          value={noticePeriod}
          onChange={(e) => setNoticePeriod(e.target.value)}
          placeholder="e.g. 2"
          className="flex h-9 w-32 rounded-md border border-border bg-surface px-3 py-1 text-sm text-text-primary focus:ring-2 focus:ring-accent focus:outline-none"
        />
      </div>

      <Button type="submit" variant="primary" disabled={isSaving}>
        {isSaving ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
        Save changes
      </Button>
    </form>
  )
}
