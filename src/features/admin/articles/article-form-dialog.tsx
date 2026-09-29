import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { type ArticleCreatePayload, type ArticleUpdatePayload } from '@/lib/admin-api'
import {
  useAdminArticle,
  useCreateArticle,
  useUpdateArticle,
} from '@/features/admin/articles/use-admin-articles'

interface ArticleFormDialogProps {
  /** null = closed, 'new' = create mode, string = edit mode (article id) */
  articleId: string | 'new' | null
  onClose: () => void
}

function parseTags(raw: string): string[] {
  return raw
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
}

export function ArticleFormDialog({ articleId, onClose }: ArticleFormDialogProps) {
  const isNew = articleId === 'new'
  const editId = isNew || articleId === null ? null : articleId

  const { data: existing, isLoading: loadingExisting } = useAdminArticle(editId)
  const create = useCreateArticle()
  const update = useUpdateArticle()

  const [title, setTitle] = useState(existing?.title ?? '')
  const [category, setCategory] = useState(existing?.category ?? '')
  const [summary, setSummary] = useState(existing?.summary ?? '')
  const [body, setBody] = useState(existing?.body ?? '')
  const [tags, setTags] = useState(existing?.tags.join(', ') ?? '')
  const [featured, setFeatured] = useState(existing?.featured ?? false)
  const [previous, setPrevious] = useState({ existing, isNew })

  // Apply the existing data/mode reset before children render, without an effect.
  if (existing !== previous.existing || isNew !== previous.isNew) {
    setPrevious({ existing, isNew })
    if (isNew) {
      setTitle('')
      setCategory('')
      setSummary('')
      setBody('')
      setTags('')
      setFeatured(false)
    } else if (existing) {
      setTitle(existing.title)
      setCategory(existing.category)
      setSummary(existing.summary)
      setBody(existing.body ?? '')
      setTags(existing.tags.join(', '))
      setFeatured(existing.featured)
    }
  }

  const isSaving = create.isPending || update.isPending

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (isNew) {
      const payload: ArticleCreatePayload = {
        title,
        summary,
        body: body || null,
        category,
        tags: parseTags(tags),
        featured,
      }
      create.mutate(payload, { onSuccess: onClose })
    } else if (editId) {
      const payload: ArticleUpdatePayload = {
        title,
        summary,
        body: body || null,
        category,
        tags: parseTags(tags),
        featured,
      }
      update.mutate({ id: editId, payload }, { onSuccess: onClose })
    }
  }

  const open = articleId !== null
  const dialogTitle = isNew ? 'New article' : 'Edit article'

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose()
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{dialogTitle}</DialogTitle>
          <DialogDescription>
            {isNew
              ? 'Creates a draft. Publish when ready.'
              : 'Changes are saved as a draft update. Status is unchanged.'}
          </DialogDescription>
        </DialogHeader>

        {!isNew && loadingExisting ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={24} className="animate-spin text-text-tertiary" aria-hidden />
          </div>
        ) : (
          <form id="article-form" onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1.5">
                <label className="text-sm font-medium text-text-primary" htmlFor="af-title">
                  Title <span className="text-error">*</span>
                </label>
                <Input
                  id="af-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  maxLength={300}
                  placeholder="How I built X with Y"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-text-primary" htmlFor="af-category">
                  Category <span className="text-error">*</span>
                </label>
                <Input
                  id="af-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                  maxLength={50}
                  placeholder="Backend, AI, DevOps…"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-text-primary" htmlFor="af-tags">
                  Tags <span className="font-normal text-text-tertiary">(comma-separated)</span>
                </label>
                <Input
                  id="af-tags"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="FastAPI, PostgreSQL, async"
                />
              </div>

              <div className="col-span-2 space-y-1.5">
                <label className="text-sm font-medium text-text-primary" htmlFor="af-summary">
                  Summary <span className="text-error">*</span>
                </label>
                <Textarea
                  id="af-summary"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  required
                  rows={3}
                  placeholder="2–3 sentences shown on the article list cards."
                />
              </div>

              <div className="col-span-2 space-y-1.5">
                <label className="text-sm font-medium text-text-primary" htmlFor="af-body">
                  Body <span className="font-normal text-text-tertiary">(Markdown, optional)</span>
                </label>
                <Textarea
                  id="af-body"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={14}
                  placeholder="# Introduction&#10;&#10;Write your article content here in Markdown…"
                  className="font-mono text-xs leading-relaxed"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-accent"
              />
              <span className="text-text-primary">Featured article</span>
              <span className="text-text-tertiary">(highlighted on the writing page)</span>
            </label>
          </form>
        )}

        <DialogFooter>
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="article-form"
            variant="primary"
            disabled={isSaving || loadingExisting}
          >
            {isSaving && <Loader2 size={14} className="animate-spin" aria-hidden />}
            {isNew ? 'Create draft' : 'Save changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
