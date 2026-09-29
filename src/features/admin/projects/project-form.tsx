import { useRef, useState, type FormEvent } from 'react'
import { useBeforeUnload, useBlocker, useNavigate } from 'react-router-dom'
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
import {
  AdminApiError,
  type AdminProjectDetail,
  type AdminProjectLink,
  type ProjectCreatePayload,
} from '@/lib/admin-api'
import { useCreateProject, useUpdateProject } from './use-admin-projects'

interface ProjectFormProps {
  project?: AdminProjectDetail
}

function initialValues(project?: AdminProjectDetail) {
  return {
    title: project?.title ?? '',
    subtitle: project?.subtitle ?? '',
    description: project?.description ?? '',
    category: project?.category ?? '',
    techStack: project?.tech_stack.join(', ') ?? '',
    thumbnail: project?.thumbnail_url ?? '',
    featured: project?.is_featured ?? false,
    order: String(project?.display_order ?? 0),
    links: project?.links ?? [],
  }
}

function validUrl(value: string) {
  try {
    const url = new URL(value)
    return (
      ['http:', 'https:'].includes(url.protocol) &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password &&
      !/\s/.test(value) &&
      value.length <= 500
    )
  } catch {
    return false
  }
}

export function ProjectForm({ project }: ProjectFormProps) {
  const [values, setValues] = useState(() => initialValues(project))
  const [saved, setSaved] = useState(() => JSON.stringify(initialValues(project)))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState('')
  const create = useCreateProject()
  const update = useUpdateProject()
  const navigate = useNavigate()
  const allowNavigation = useRef(false)
  const submitting = useRef(false)
  const pending = create.isPending || update.isPending
  const dirty = JSON.stringify(values) !== saved
  const blocker = useBlocker(() => !allowNavigation.current && (dirty || pending))
  useBeforeUnload((event) => {
    if (dirty || pending) {
      event.preventDefault()
      event.returnValue = ''
    }
  })

  function change<K extends keyof typeof values>(key: K, value: (typeof values)[K]) {
    setValues((previous) => ({ ...previous, [key]: value }))
    setErrors((previous) => {
      const next = { ...previous }
      delete next[key]
      return next
    })
    setServerError('')
  }

  function updateLink(index: number, key: keyof AdminProjectLink, value: string) {
    change(
      'links',
      values.links.map((link, i) => (i === index ? { ...link, [key]: value } : link)),
    )
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (pending || submitting.current) return
    const nextErrors: Record<string, string> = {}
    for (const [key, label, max] of [
      ['title', 'Title', 300],
      ['description', 'Description', 5000],
      ['category', 'Category', 50],
    ] as const) {
      if (!values[key].trim() || values[key].trim().length > max)
        nextErrors[key] = `${label} must contain 1–${max} characters.`
    }
    if (values.subtitle.trim().length > 500)
      nextErrors.subtitle = 'Subtitle must be at most 500 characters.'
    const tech = values.techStack.trim()
      ? values.techStack.split(',').map((item) => item.trim())
      : []
    if (tech.length > 20 || tech.some((item) => !item || item.length > 50))
      nextErrors.techStack = 'Use up to 20 technologies, each containing 1–50 characters.'
    const order = Number(values.order)
    if (!values.order.trim() || !Number.isInteger(order) || order < 0 || order > 9999)
      nextErrors.order = 'Order must be a whole number between 0 and 9999.'
    if (values.thumbnail.trim() && !validUrl(values.thumbnail.trim()))
      nextErrors.thumbnail =
        'Use an HTTP(S) URL of at most 500 characters, without credentials or spaces.'
    const links = values.links.map((link) => ({
      ...link,
      label: link.label.trim(),
      href: link.href.trim(),
    }))
    if (
      links.length > 10 ||
      links.some(
        (link) =>
          !link.label ||
          link.label.length > 100 ||
          !validUrl(link.href) ||
          !['github', 'demo', 'case-study', 'article'].includes(link.type),
      )
    )
      nextErrors.links =
        'Each link needs a label (1–100 characters), an HTTP(S) URL, and a supported type. Maximum 10 links.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setServerError('')
    const payload: ProjectCreatePayload = {
      title: values.title.trim(),
      subtitle: values.subtitle.trim() || null,
      description: values.description.trim(),
      category: values.category.trim(),
      tech_stack: tech,
      thumbnail_url: values.thumbnail.trim() || null,
      is_featured: values.featured,
      display_order: order,
      links,
    }
    submitting.current = true
    try {
      const result = project
        ? await update.mutateAsync({ id: project.id, payload })
        : await create.mutateAsync(payload)
      setSaved(JSON.stringify(values))
      if (!project) {
        allowNavigation.current = true
        void navigate(`/admin/projects/${result.id}/edit`, { replace: true })
      }
    } catch (error) {
      setServerError(
        error instanceof AdminApiError
          ? error.status === 422
            ? 'The server rejected a field. Check the values and try saving again.'
            : error.detail
          : 'Unable to save the project. Your changes are preserved; try again.',
      )
    } finally {
      submitting.current = false
    }
  }

  function feedback(key: string) {
    return errors[key] ? (
      <p id={`error-${key}`} className="text-sm text-error">
        {errors[key]}
      </p>
    ) : null
  }

  return (
    <>
      <form onSubmit={(event) => void submit(event)} noValidate className="space-y-6">
        {serverError && (
          <p role="alert" className="rounded-md border border-error p-3 text-error">
            {serverError}
          </p>
        )}
        {Object.keys(errors).length > 0 && (
          <p role="alert" className="text-error">
            Please correct the highlighted fields.
          </p>
        )}
        <fieldset disabled={pending} className="space-y-5">
          <div>
            <label htmlFor="project-title">Title</label>
            <Input
              id="project-title"
              required
              maxLength={300}
              value={values.title}
              onChange={(e) => change('title', e.target.value)}
              aria-invalid={Boolean(errors.title)}
              aria-describedby="error-title"
            />
            {feedback('title')}
          </div>
          <div>
            <label htmlFor="project-subtitle">Subtitle (optional)</label>
            <Input
              id="project-subtitle"
              maxLength={500}
              value={values.subtitle}
              onChange={(e) => change('subtitle', e.target.value)}
              aria-invalid={Boolean(errors.subtitle)}
              aria-describedby="error-subtitle"
            />
            {feedback('subtitle')}
          </div>
          <div>
            <label htmlFor="project-description">Description</label>
            <Textarea
              id="project-description"
              rows={6}
              required
              maxLength={5000}
              value={values.description}
              onChange={(e) => change('description', e.target.value)}
              aria-invalid={Boolean(errors.description)}
              aria-describedby="error-description"
            />
            {feedback('description')}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="project-category">Category</label>
              <Input
                id="project-category"
                list="project-categories"
                required
                maxLength={50}
                value={values.category}
                onChange={(e) => change('category', e.target.value)}
                aria-invalid={Boolean(errors.category)}
                aria-describedby="error-category"
              />
              <datalist id="project-categories">
                {['Backend', 'AI', 'SaaS', 'DevOps'].map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              {feedback('category')}
            </div>
            <div>
              <label htmlFor="project-order">Display order</label>
              <Input
                id="project-order"
                type="number"
                min={0}
                max={9999}
                step={1}
                value={values.order}
                onChange={(e) => change('order', e.target.value)}
                aria-invalid={Boolean(errors.order)}
                aria-describedby="error-order"
              />
              {feedback('order')}
            </div>
          </div>
          <div>
            <label htmlFor="project-tech">Tech stack (comma-separated)</label>
            <Input
              id="project-tech"
              value={values.techStack}
              onChange={(e) => change('techStack', e.target.value)}
              aria-invalid={Boolean(errors.techStack)}
              aria-describedby="error-techStack"
            />
            {feedback('techStack')}
          </div>
          <div>
            <label htmlFor="project-thumbnail">Thumbnail URL (optional)</label>
            <Input
              id="project-thumbnail"
              type="url"
              maxLength={500}
              value={values.thumbnail}
              onChange={(e) => change('thumbnail', e.target.value)}
              aria-invalid={Boolean(errors.thumbnail)}
              aria-describedby="error-thumbnail"
            />
            {feedback('thumbnail')}
          </div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={values.featured}
              onChange={(e) => change('featured', e.target.checked)}
            />
            Featured project
          </label>
          <fieldset className="space-y-3">
            <legend className="font-medium">Project links</legend>
            {values.links.map((link, index) => (
              <div
                key={index}
                className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-2"
              >
                <label>
                  Link {index + 1} label
                  <Input
                    maxLength={100}
                    value={link.label}
                    onChange={(e) => updateLink(index, 'label', e.target.value)}
                  />
                </label>
                <label>
                  Link {index + 1} URL
                  <Input
                    type="url"
                    maxLength={500}
                    value={link.href}
                    onChange={(e) => updateLink(index, 'href', e.target.value)}
                  />
                </label>
                <label>
                  Link {index + 1} type
                  <select
                    className="block w-full rounded border border-border bg-surface p-2"
                    value={link.type}
                    onChange={(e) => updateLink(index, 'type', e.target.value)}
                  >
                    <option value="github">GitHub</option>
                    <option value="demo">Demo</option>
                    <option value="case-study">Case study</option>
                    <option value="article">Article</option>
                  </select>
                </label>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() =>
                    change(
                      'links',
                      values.links.filter((_, i) => i !== index),
                    )
                  }
                >
                  Remove link {index + 1}
                </Button>
              </div>
            ))}
            {feedback('links')}
            <Button
              type="button"
              variant="secondary"
              disabled={values.links.length >= 10}
              onClick={() =>
                change('links', [...values.links, { label: '', href: '', type: 'github' }])
              }
            >
              Add link
            </Button>
          </fieldset>
        </fieldset>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending || (Boolean(project) && !dirty)}>
            {pending ? 'Saving…' : project ? 'Save changes' : 'Create draft'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={pending}
            onClick={() => void navigate('/admin/projects')}
          >
            Back to projects
          </Button>
          <span role="status" className="text-sm text-text-secondary">
            {dirty
              ? 'Unsaved changes'
              : project
                ? 'All changes saved'
                : 'New projects start as drafts'}
          </span>
        </div>
      </form>
      <Dialog
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => {
          if (!open && blocker.state === 'blocked') blocker.reset()
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Leave this project?</DialogTitle>
            <DialogDescription>
              {pending
                ? 'Wait for saving to finish before leaving.'
                : 'Your unsaved changes will be lost.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="secondary"
              onClick={() => {
                if (blocker.state === 'blocked') blocker.reset()
              }}
            >
              Keep editing
            </Button>
            <Button
              variant="danger"
              disabled={pending}
              onClick={() => {
                if (blocker.state === 'blocked') blocker.proceed()
              }}
            >
              Discard changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
