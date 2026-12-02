import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AdminApiError, AdminNetworkError } from '@/lib/admin-api'
import {
  downloadResumeVersion,
  validateResumeUpload,
  type ResumeAction,
  type ResumeVersion,
} from '@/lib/admin-resume-api'
import { useResumeVersionMutation, useResumeVersions } from './use-resume-versions'

function errorMessage(error: unknown): string {
  return error instanceof AdminApiError || error instanceof AdminNetworkError
    ? error.message
    : 'Unable to complete the request. Please try again.'
}

const ACTION_LABELS = { activate: 'Activate', deactivate: 'Deactivate', delete: 'Delete' } as const

export function ResumeVersionsPanel() {
  const query = useResumeVersions()
  const mutation = useResumeVersionMutation()
  const [label, setLabel] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)
  const [confirmation, setConfirmation] = useState<{
    action: ResumeAction
    version: ResumeVersion
  } | null>(null)
  const guard = useRef(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)
  const actionButton = useRef<HTMLButtonElement | null>(null)
  const busy = mutation.isPending || downloading
  const disabled = busy || query.isFetching

  useEffect(() => {
    if (!file && !busy) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [file, busy])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (guard.current || disabled) return
    const message = validateResumeUpload(file, label)
    setError(message)
    if (message || !file) return
    guard.current = true
    try {
      await mutation.mutateAsync({ action: 'upload', file, label })
      setFile(null)
      setLabel('')
      if (fileInput.current) fileInput.current.value = ''
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      guard.current = false
    }
  }

  async function confirm() {
    if (!confirmation || guard.current) return
    guard.current = true
    setError(null)
    try {
      await mutation.mutateAsync({ action: confirmation.action, id: confirmation.version.id })
      setConfirmation(null)
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      guard.current = false
    }
  }

  async function download(id: string) {
    if (guard.current) return
    guard.current = true
    setDownloading(true)
    setError(null)
    try {
      await downloadResumeVersion(id)
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setDownloading(false)
      guard.current = false
    }
  }

  return (
    <section aria-labelledby="resume-versions-title" className="space-y-6">
      <div>
        <h2
          id="resume-versions-title"
          ref={heading}
          tabIndex={-1}
          className="text-xl font-semibold"
        >
          PDF versions
        </h2>
        <p className="mt-1 text-sm text-text-secondary">
          Upload a PDF, then activate it to make it publicly downloadable. Keep up to 20 versions.
        </p>
      </div>
      {query.isPending && <p role="status">Loading resume versions…</p>}
      {query.isError && (
        <div role="alert" className="space-y-2">
          <p>Unable to load resume versions. {errorMessage(query.error)}</p>
          <Button onClick={() => void query.refetch()} disabled={query.isFetching}>
            Retry
          </Button>
        </div>
      )}
      {query.data && !query.isError && (
        <>
          <form
            onSubmit={(event) => void submit(event)}
            aria-label="Upload resume"
            className="space-y-4 rounded-lg border border-border p-4"
          >
            <div>
              <label htmlFor="resume-label" className="text-sm font-medium">
                Version label
              </label>
              <Input
                id="resume-label"
                value={label}
                maxLength={100}
                disabled={busy}
                onChange={(event) => setLabel(event.target.value)}
                placeholder="e.g. September 2026"
              />
            </div>
            <div>
              <label htmlFor="resume-file" className="text-sm font-medium">
                Resume PDF
              </label>
              <Input
                ref={fileInput}
                id="resume-file"
                type="file"
                accept=".pdf,application/pdf"
                disabled={busy}
                aria-describedby="resume-file-help"
                onChange={(event) => {
                  setFile(event.target.files?.[0] ?? null)
                  setError(null)
                }}
              />
              <p id="resume-file-help" className="mt-1 text-xs text-text-secondary">
                PDF only, up to 5 MiB and 20 pages. Encrypted PDFs, forms, scripts and attachments
                are not accepted.
              </p>
            </div>
            <Button
              type="submit"
              variant="primary"
              disabled={disabled || query.data.items.length >= query.data.max_versions}
            >
              {mutation.isPending && !confirmation ? 'Uploading…' : 'Upload PDF'}
            </Button>
            {query.data.items.length >= query.data.max_versions && (
              <p role="status">
                Version limit reached. Delete an inactive version to upload another.
              </p>
            )}
          </form>
          {!query.data.active_version_id && (
            <p className="text-sm text-text-secondary">
              No managed PDF is active. An existing legacy download stays available until you first
              activate a version.
            </p>
          )}
          {query.data.items.length === 0 ? (
            <p>No resume versions yet.</p>
          ) : (
            <ul className="space-y-3" aria-label="Resume versions">
              {query.data.items.map((version) => (
                <li
                  key={version.id}
                  className="space-y-3 rounded-lg border border-border bg-surface p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="min-w-0 font-semibold break-all">{version.label}</h3>
                    <span
                      className={
                        version.is_active
                          ? 'text-sm font-medium text-accent'
                          : 'text-sm text-text-secondary'
                      }
                    >
                      {version.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-sm break-all text-text-secondary">
                    {version.original_filename}
                  </p>
                  <p className="text-xs text-text-secondary">
                    {(version.size_bytes / 1024).toFixed(1)} KiB · Uploaded{' '}
                    {new Date(version.uploaded_at).toLocaleString()}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      disabled={disabled}
                      onClick={() => void download(version.id)}
                      aria-label={`Download ${version.label}`}
                    >
                      Download
                    </Button>
                    {(['activate', 'deactivate', 'delete'] as const)
                      .filter((action) =>
                        version.is_active ? action === 'deactivate' : action !== 'deactivate',
                      )
                      .map((action) => (
                        <Button
                          key={action}
                          size="sm"
                          disabled={disabled}
                          variant={action === 'delete' ? 'danger' : 'secondary'}
                          aria-label={`${ACTION_LABELS[action]} ${version.label}`}
                          onClick={(event) => {
                            actionButton.current = event.currentTarget
                            setError(null)
                            setConfirmation({ action, version })
                          }}
                        >
                          {ACTION_LABELS[action]}
                        </Button>
                      ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {downloading && <p role="status">Preparing download…</p>}
      {error && !confirmation && (
        <p role="alert" className="text-error">
          {error}
        </p>
      )}
      <Dialog
        open={confirmation !== null}
        onOpenChange={(open) => {
          if (!open && !guard.current) {
            setConfirmation(null)
            setError(null)
          }
        }}
      >
        <DialogContent
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            cancelButton.current?.focus()
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            if (actionButton.current?.isConnected) actionButton.current.focus()
            else heading.current?.focus()
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {confirmation ? ACTION_LABELS[confirmation.action] : 'Update'} resume?
            </DialogTitle>
            <DialogDescription>
              {confirmation?.action === 'delete'
                ? `Permanently delete “${confirmation.version.label}” and its PDF? This cannot be undone.`
                : confirmation?.action === 'deactivate'
                  ? 'The public PDF download will become unavailable until another version is activated.'
                  : `Make “${confirmation?.version.label}” publicly downloadable? This replaces the current public PDF.`}
            </DialogDescription>
          </DialogHeader>
          {error && (
            <p role="alert" className="text-error">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              ref={cancelButton}
              disabled={busy}
              onClick={() => {
                setConfirmation(null)
                setError(null)
              }}
            >
              Cancel
            </Button>
            <Button
              variant={confirmation?.action === 'delete' ? 'danger' : 'primary'}
              disabled={busy}
              onClick={() => void confirm()}
            >
              {busy ? 'Saving…' : 'Confirm'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
