/**
 * AdminCaseStudiesPage — admin editor for case studies at /admin/case-studies.
 *
 * List view: shows all case studies with status badges, publish/unpublish toggle, delete.
 * Edit view: metadata (slug, disclaimer) + full JSON content editor.
 * Create view: new case study form.
 */

import { useState } from 'react'
import { Loader2, Plus, Trash2, Pencil, ChevronLeft, Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { usePageTitle } from '@/hooks/use-page-title'
import {
  useAdminCaseStudies,
  useCreateCaseStudy,
  useUpdateCaseStudy,
  usePublishCaseStudy,
  useUnpublishCaseStudy,
  useDeleteCaseStudy,
} from '@/features/admin/case-studies/use-admin-case-studies'
import type { AdminCaseStudyOut } from '@/lib/admin-api'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function safeStringify(obj: unknown): string {
  try {
    return JSON.stringify(obj, null, 2)
  } catch {
    return '{}'
  }
}

function safeParse(str: string): { ok: true; value: Record<string, unknown> } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(str) as unknown
    if (typeof parsed !== 'object' || Array.isArray(parsed) || parsed === null) {
      return { ok: false, error: 'Content must be a JSON object' }
    }
    return { ok: true, value: parsed as Record<string, unknown> }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

// ─── Create form ──────────────────────────────────────────────────────────────

function CreateForm({ onCancel }: { onCancel: () => void }) {
  const create = useCreateCaseStudy()
  const [slug, setSlug] = useState('')
  const [disclaimer, setDisclaimer] = useState('')
  const [contentStr, setContentStr] = useState('{}')
  const [jsonError, setJsonError] = useState<string | null>(null)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const parsed = safeParse(contentStr)
    if (!parsed.ok) {
      setJsonError(parsed.error)
      return
    }
    setJsonError(null)
    create.mutate(
      {
        slug: slug.trim(),
        disclaimer: disclaimer.trim() || null,
        content: parsed.value,
      },
      { onSuccess: onCancel },
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-border bg-surface p-6">
      <h2 className="text-sm font-semibold text-text-primary">New Case Study</h2>

      <div className="space-y-1">
        <label className="text-xs text-text-secondary">Project slug *</label>
        <Input
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          placeholder="interviewpilot-ai"
          required
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs text-text-secondary">Disclaimer (optional)</label>
        <Textarea
          value={disclaimer}
          onChange={(e) => setDisclaimer(e.target.value)}
          placeholder="This project is actively in development…"
          rows={3}
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs text-text-secondary">Content JSON</label>
        <Textarea
          value={contentStr}
          onChange={(e) => { setContentStr(e.target.value); setJsonError(null) }}
          className="font-mono text-xs"
          rows={12}
          placeholder="{}"
        />
        {jsonError && <p className="text-xs text-red-500">{jsonError}</p>}
      </div>

      <div className="flex gap-2">
        <Button type="submit" variant="primary" size="sm" disabled={create.isPending}>
          {create.isPending && <Loader2 size={14} className="animate-spin" aria-hidden />}
          Create
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

// ─── Edit form ────────────────────────────────────────────────────────────────

function EditForm({ cs, onBack }: { cs: AdminCaseStudyOut; onBack: () => void }) {
  const update = useUpdateCaseStudy(cs.id)
  const [slug, setSlug] = useState(cs.slug)
  const [disclaimer, setDisclaimer] = useState(cs.disclaimer ?? '')
  const [contentStr, setContentStr] = useState(safeStringify(cs.content))
  const [jsonError, setJsonError] = useState<string | null>(null)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const parsed = safeParse(contentStr)
    if (!parsed.ok) {
      setJsonError(parsed.error)
      return
    }
    setJsonError(null)
    update.mutate(
      {
        slug: slug.trim(),
        disclaimer: disclaimer.trim() || null,
        content: parsed.value,
      },
      { onSuccess: onBack },
    )
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1 text-sm text-text-secondary hover:text-text-primary"
      >
        <ChevronLeft size={14} aria-hidden />
        Back to list
      </button>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-border bg-surface p-6">
        <h2 className="text-sm font-semibold text-text-primary">
          Editing: <span className="font-mono">{cs.slug}</span>
        </h2>

        <div className="space-y-1">
          <label className="text-xs text-text-secondary">Project slug *</label>
          <Input
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs text-text-secondary">Disclaimer</label>
          <Textarea
            value={disclaimer}
            onChange={(e) => setDisclaimer(e.target.value)}
            rows={3}
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs text-text-secondary">Content JSON</label>
          <Textarea
            value={contentStr}
            onChange={(e) => { setContentStr(e.target.value); setJsonError(null) }}
            className="font-mono text-xs"
            rows={24}
          />
          {jsonError && <p className="text-xs text-red-500">{jsonError}</p>}
        </div>

        <div className="flex gap-2">
          <Button type="submit" variant="primary" size="sm" disabled={update.isPending}>
            {update.isPending && <Loader2 size={14} className="animate-spin" aria-hidden />}
            Save
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onBack}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}

// ─── Case study row ───────────────────────────────────────────────────────────

function CaseStudyRow({
  cs,
  onEdit,
}: {
  cs: AdminCaseStudyOut
  onEdit: (cs: AdminCaseStudyOut) => void
}) {
  const publish = usePublishCaseStudy()
  const unpublish = useUnpublishCaseStudy()
  const del = useDeleteCaseStudy()

  const isPublished = cs.status === 'published'

  function handleToggleStatus() {
    if (isPublished) {
      unpublish.mutate(cs.id)
    } else {
      publish.mutate(cs.id)
    }
  }

  function handleDelete() {
    if (window.confirm(`Delete case study "${cs.slug}"? This cannot be undone.`)) {
      del.mutate(cs.id)
    }
  }

  const isBusy = publish.isPending || unpublish.isPending || del.isPending

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-text-primary">{cs.slug}</p>
        {cs.disclaimer && (
          <p className="mt-0.5 truncate text-xs text-text-tertiary">{cs.disclaimer}</p>
        )}
      </div>

      <Badge
        variant={isPublished ? 'success' : 'default'}
        size="sm"
      >
        {isPublished ? 'Published' : 'Draft'}
      </Badge>

      <div className="flex shrink-0 gap-1">
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          onClick={handleToggleStatus}
          disabled={isBusy}
          title={isPublished ? 'Unpublish' : 'Publish'}
        >
          {isBusy
            ? <Loader2 size={14} className="animate-spin" aria-hidden />
            : isPublished
              ? <EyeOff size={14} aria-hidden />
              : <Eye size={14} aria-hidden />
          }
        </Button>

        <Button
          variant="ghost"
          size="sm"
          iconOnly
          onClick={() => onEdit(cs)}
          title="Edit"
        >
          <Pencil size={14} aria-hidden />
        </Button>

        <Button
          variant="ghost"
          size="sm"
          iconOnly
          onClick={handleDelete}
          disabled={isBusy}
          title="Delete"
          className="text-red-500 hover:text-red-600"
        >
          <Trash2 size={14} aria-hidden />
        </Button>
      </div>
    </div>
  )
}

// ─── List view ────────────────────────────────────────────────────────────────

function ListView({
  onEdit,
  onNew,
}: {
  onEdit: (cs: AdminCaseStudyOut) => void
  onNew: () => void
}) {
  const { data, isLoading } = useAdminCaseStudies()

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2].map((i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-text-secondary">
          {data?.length ?? 0} case {data?.length === 1 ? 'study' : 'studies'}
        </p>
        <Button variant="secondary" size="sm" onClick={onNew}>
          <Plus size={14} className="mr-1" aria-hidden />
          New
        </Button>
      </div>

      {data?.length === 0 && (
        <p className="rounded-xl border border-border bg-surface p-6 text-center text-sm text-text-tertiary">
          No case studies yet. Create one to get started.
        </p>
      )}

      {data?.map((cs) => (
        <CaseStudyRow key={cs.id} cs={cs} onEdit={onEdit} />
      ))}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type View = { type: 'list' } | { type: 'create' } | { type: 'edit'; cs: AdminCaseStudyOut }

export function AdminCaseStudiesPage() {
  usePageTitle('Case Studies — Admin')
  const [view, setView] = useState<View>({ type: 'list' })

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <div>
        <h1 className="text-xl font-bold text-text-primary">Case Studies</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Manage case study content for project detail pages.
        </p>
      </div>

      {view.type === 'list' && (
        <ListView
          onEdit={(cs) => setView({ type: 'edit', cs })}
          onNew={() => setView({ type: 'create' })}
        />
      )}

      {view.type === 'create' && (
        <CreateForm onCancel={() => setView({ type: 'list' })} />
      )}

      {view.type === 'edit' && (
        <EditForm cs={view.cs} onBack={() => setView({ type: 'list' })} />
      )}
    </div>
  )
}
