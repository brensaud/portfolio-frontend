import { useState } from 'react'
import { toast } from 'sonner'
import {
  useAdminSubscribers,
  useDeleteSubscriber,
} from '@/features/admin/newsletter/use-admin-newsletter'
import { adminSubscribersExportUrl, type SubscriberStatus } from '@/lib/admin-api'

const STATUS_LABELS: Record<SubscriberStatus, string> = {
  active: 'Active',
  pending: 'Pending',
  unsubscribed: 'Unsubscribed',
}

const STATUS_CLASSES: Record<SubscriberStatus, string> = {
  active: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  unsubscribed: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400',
}

export default function AdminNewsletterPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<SubscriberStatus | ''>('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  const { data, isLoading } = useAdminSubscribers({
    page,
    page_size: 20,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(status ? { status } : {}),
  })

  const { mutate: deleteSubscriber, isPending: isDeleting } = useDeleteSubscriber()

  function handleSearchChange(e: React.ChangeEvent<HTMLInputElement>) {
    setSearch(e.target.value)
    // Debounce via a simple timeout-free approach: reset page, update debounced
    setPage(1)
    setDebouncedSearch(e.target.value)
  }

  function handleStatusChange(e: React.ChangeEvent<HTMLSelectElement>) {
    setStatus(e.target.value as SubscriberStatus | '')
    setPage(1)
  }

  function handleDelete(id: string, email: string) {
    if (!confirm(`Permanently delete subscriber ${email}? This cannot be undone.`)) return
    deleteSubscriber(id, {
      onSuccess: () => toast.success('Subscriber deleted.'),
      onError: () => toast.error('Failed to delete subscriber.'),
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">Newsletter Subscribers</h1>
        <p className="text-muted-foreground text-sm">
          Manage subscribers. Export for use in email campaigns.
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            placeholder="Search email…"
            value={search}
            onChange={handleSearchChange}
            className="border-input focus-visible:ring-ring h-9 w-56 rounded-md border bg-background px-3 text-sm focus-visible:ring-1 focus-visible:outline-none"
          />
          <select
            value={status}
            onChange={handleStatusChange}
            className="border-input focus-visible:ring-ring h-9 rounded-md border bg-background px-3 text-sm focus-visible:ring-1 focus-visible:outline-none"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="unsubscribed">Unsubscribed</option>
          </select>
        </div>
        <a
          href={adminSubscribersExportUrl()}
          download="subscribers.csv"
          className="border-input hover:text-accent-foreground inline-flex items-center gap-1.5 rounded-md border bg-background px-3 py-2 text-sm transition-colors hover:bg-accent"
        >
          Export CSV
        </a>
      </div>

      {/* Table */}
      {isLoading ? (
        <p className="text-muted-foreground text-sm">Loading…</p>
      ) : !data || data.total === 0 ? (
        <div className="text-muted-foreground rounded-lg border border-dashed p-12 text-center">
          No subscribers found.
        </div>
      ) : (
        <>
          <p className="text-muted-foreground text-sm">
            {data.total} subscriber{data.total !== 1 ? 's' : ''}
          </p>
          <div className="overflow-hidden rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 border-b">
                  <th className="px-4 py-3 text-left font-medium">Email</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-left font-medium">Source</th>
                  <th className="px-4 py-3 text-left font-medium">Confirmed</th>
                  <th className="px-4 py-3 text-left font-medium">Subscribed</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.items.map((sub) => (
                  <tr key={sub.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs">{sub.email}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_CLASSES[sub.status]}`}
                      >
                        {STATUS_LABELS[sub.status]}
                      </span>
                    </td>
                    <td className="text-muted-foreground px-4 py-3">{sub.source ?? '—'}</td>
                    <td className="text-muted-foreground px-4 py-3">
                      {sub.confirmed_at ? new Date(sub.confirmed_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="text-muted-foreground px-4 py-3">
                      {new Date(sub.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleDelete(sub.id, sub.email)}
                        disabled={isDeleting}
                        className="text-destructive hover:text-destructive/80 text-xs font-medium disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {data.pages > 1 && (
            <div className="flex items-center justify-end gap-2 text-sm">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-md border px-3 py-1.5 hover:bg-accent disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-muted-foreground">
                Page {page} of {data.pages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
                disabled={page === data.pages}
                className="rounded-md border px-3 py-1.5 hover:bg-accent disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
