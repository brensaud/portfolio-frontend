/**
 * AdminProjectsPage — admin Projects list.
 *
 * Features: filter by status, inline publish/unpublish/archive, feature toggle,
 * ↑/↓ display_order reorder, delete confirm dialog.
 */

import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Star,
  Trash2,
  ArrowUp,
  ArrowDown,
} from 'lucide-react'
import { usePageTitle } from '@/hooks/use-page-title'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  type AdminProjectStatus,
  type AdminProjectSummary,
  type AdminProjectSort,
} from '@/lib/admin-api'
import { ProjectStatusBadge } from '@/features/admin/projects/project-status-badge'
import {
  useAdminProjects,
  usePublishProject,
  useUnpublishProject,
  useArchiveProject,
  useFeatureProject,
  useDeleteProject,
  useReorderProjects,
} from '@/features/admin/projects/use-admin-projects'

type StatusFilter = AdminProjectStatus | 'all'

const PAGE_SIZE = 20

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <tr key={i} className="border-b border-border">
          <td className="px-4 py-3">
            <Skeleton variant="text" className="w-16" />
          </td>
          <td className="px-4 py-3">
            <Skeleton variant="text" className="w-48" />
          </td>
          <td className="px-4 py-3">
            <Skeleton variant="text" className="w-20" />
          </td>
          <td className="px-4 py-3">
            <Skeleton variant="text" className="w-16" />
          </td>
          <td className="px-4 py-3">
            <Skeleton variant="rect" className="h-7 w-28" />
          </td>
        </tr>
      ))}
    </>
  )
}

export function AdminProjectsPage() {
  usePageTitle('Projects')

  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<AdminProjectSort>('display_order_asc')
  const [pendingVisibility, setPendingVisibility] = useState<{
    project: AdminProjectSummary
    action: 'unpublish' | 'archive'
  } | null>(null)
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)
  const [pendingDeleteTitle, setPendingDeleteTitle] = useState('')

  const publish = usePublishProject()
  const unpublish = useUnpublishProject()
  const archive = useArchiveProject()
  const feature = useFeatureProject()
  const del = useDeleteProject()
  const reorder = useReorderProjects()

  const anyPending =
    publish.isPending ||
    unpublish.isPending ||
    archive.isPending ||
    feature.isPending ||
    del.isPending ||
    reorder.isPending

  const { data, isLoading, isError, isFetching, isPlaceholderData, refetch } = useAdminProjects({
    page,
    pageSize: PAGE_SIZE,
    status: statusFilter === 'all' ? null : statusFilter,
    search,
    sort,
  })

  if (data && !isPlaceholderData && !isFetching && !isError && page > Math.max(1, data.pages)) {
    setPage(Math.max(1, data.pages))
  }
  const actionsDisabled = anyPending || isFetching

  const handleStatusChange = useCallback((val: string) => {
    setStatusFilter(val as StatusFilter)
    setPage(1)
  }, [])

  const handleDeleteRequest = useCallback((project: AdminProjectSummary) => {
    setPendingDeleteId(project.id)
    setPendingDeleteTitle(project.title)
  }, [])

  const handleDeleteConfirm = useCallback(() => {
    if (!pendingDeleteId) return
    del.mutate(pendingDeleteId, {
      onSuccess: () => setPendingDeleteId(null),
    })
  }, [pendingDeleteId, del])

  // Move a project one slot up or down in the current page list
  const handleReorder = useCallback(
    (items: AdminProjectSummary[], index: number, direction: 'up' | 'down') => {
      const swapIndex = direction === 'up' ? index - 1 : index + 1
      if (swapIndex < 0 || swapIndex >= items.length) return
      const current = items[index]
      const target = items[swapIndex]
      if (!current || !target) return
      const reordered = items.map((p, i) => {
        if (i === index) return { id: p.id, display_order: target.display_order }
        if (i === swapIndex) return { id: p.id, display_order: current.display_order }
        return { id: p.id, display_order: p.display_order }
      })
      reorder.mutate({ items: reordered })
    },
    [reorder],
  )

  const totalPages = data?.pages ?? 0
  const items = data?.items ?? []

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      {/* Page header */}
      <div className="mb-6">
        <p className="text-xs font-medium tracking-widest text-text-tertiary uppercase">Admin</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-primary">Projects</h1>
        <Link to="/admin/projects/new" className="mt-3 inline-block text-accent underline">
          New project
        </Link>
        {data && (
          <p className="mt-1 text-sm text-text-secondary">
            {data.total === 0
              ? 'No projects'
              : `${data.total} project${data.total === 1 ? '' : 's'}`}
          </p>
        )}
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Input
          aria-label="Search projects"
          type="search"
          maxLength={200}
          placeholder="Search title or description…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
          className="sm:max-w-xs"
        />
        <Select value={statusFilter} onValueChange={handleStatusChange}>
          <SelectTrigger aria-label="Filter by status" className="h-9 w-40 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="published">Published</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
        <select
          aria-label="Sort projects"
          className="rounded-md border border-border bg-surface p-2 text-sm"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as AdminProjectSort)
            setPage(1)
          }}
        >
          <option value="display_order_asc">Display order</option>
          <option value="created_at_desc">Newest first</option>
          <option value="created_at_asc">Oldest first</option>
        </select>
      </div>

      {/* Error state */}
      {isError && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-3 rounded-lg border border-error/30 bg-error/10 px-4 py-3 text-sm text-error"
        >
          <AlertCircle size={16} aria-hidden />
          <span>Failed to load projects.</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void refetch()}
            className="ml-auto text-error"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Table */}
      {!isError && (
        <div aria-busy={isFetching} className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-raised text-left">
                <th className="px-4 py-2.5 text-xs font-medium tracking-wider text-text-tertiary uppercase">
                  Status
                </th>
                <th className="px-4 py-2.5 text-xs font-medium tracking-wider text-text-tertiary uppercase">
                  Title
                </th>
                <th className="px-4 py-2.5 text-xs font-medium tracking-wider text-text-tertiary uppercase">
                  Category
                </th>
                <th className="px-4 py-2.5 text-xs font-medium tracking-wider text-text-tertiary uppercase">
                  Order
                </th>
                <th className="px-4 py-2.5 text-xs font-medium tracking-wider text-text-tertiary uppercase">
                  Created
                </th>
                <th className="px-4 py-2.5 text-xs font-medium tracking-wider text-text-tertiary uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <SkeletonRows />
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-16 text-center text-sm text-text-tertiary">
                    No projects found.
                  </td>
                </tr>
              ) : (
                items.map((project, index) => (
                  <tr key={project.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">
                      <ProjectStatusBadge status={project.status} />
                    </td>
                    <td className="max-w-xs px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {project.is_featured && (
                          <Star
                            size={12}
                            className="shrink-0 text-amber-500"
                            aria-label="Featured"
                            fill="currentColor"
                          />
                        )}
                        <Link
                          to={`/admin/projects/${project.id}/edit`}
                          className="truncate font-medium text-text-primary underline"
                          title={project.title}
                        >
                          {project.title}
                        </Link>
                      </div>
                      <p className="truncate text-xs text-text-tertiary">{project.slug}</p>
                    </td>
                    <td className="px-4 py-3 text-text-secondary">{project.category}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-0.5">
                        <span className="mr-1">{project.display_order}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={
                            actionsDisabled ||
                            sort !== 'display_order_asc' ||
                            index === 0 ||
                            items[index - 1]?.display_order === project.display_order
                          }
                          onClick={() => handleReorder(items, index, 'up')}
                          aria-label={`Move ${project.title} up`}
                          className="h-6 w-6 p-0"
                        >
                          <ArrowUp size={12} aria-hidden />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={
                            actionsDisabled ||
                            sort !== 'display_order_asc' ||
                            index === items.length - 1 ||
                            items[index + 1]?.display_order === project.display_order
                          }
                          onClick={() => handleReorder(items, index, 'down')}
                          aria-label={`Move ${project.title} down`}
                          className="h-6 w-6 p-0"
                        >
                          <ArrowDown size={12} aria-hidden />
                        </Button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap text-text-tertiary">
                      {formatDate(project.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        {/* Feature toggle */}
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={actionsDisabled}
                          onClick={() => feature.mutate(project.id)}
                          title={project.is_featured ? 'Unfeature' : 'Feature'}
                          aria-label={
                            project.is_featured
                              ? `Unfeature ${project.title}`
                              : `Feature ${project.title}`
                          }
                          className={project.is_featured ? 'text-amber-500' : ''}
                        >
                          <Star
                            size={14}
                            aria-hidden
                            fill={project.is_featured ? 'currentColor' : 'none'}
                          />
                        </Button>
                        {/* Publish / Unpublish */}
                        {project.status === 'draft' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={actionsDisabled}
                            onClick={() => publish.mutate(project.id)}
                            aria-label={`Publish ${project.title}`}
                          >
                            <Eye size={14} aria-hidden />
                            Publish
                          </Button>
                        )}
                        {project.status === 'published' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={actionsDisabled}
                            onClick={() => setPendingVisibility({ project, action: 'unpublish' })}
                            aria-label={`Unpublish ${project.title}`}
                          >
                            Unpublish
                          </Button>
                        )}
                        {project.status === 'archived' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={actionsDisabled}
                            onClick={() => unpublish.mutate(project.id)}
                            aria-label={`Restore ${project.title} to draft`}
                          >
                            Restore to draft
                          </Button>
                        )}
                        {/* Archive */}
                        {project.status !== 'archived' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={actionsDisabled}
                            onClick={() => setPendingVisibility({ project, action: 'archive' })}
                            aria-label={`Archive ${project.title}`}
                          >
                            Archive
                          </Button>
                        )}
                        {/* Delete */}
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={actionsDisabled}
                          onClick={() => handleDeleteRequest(project)}
                          aria-label={`Delete ${project.title}`}
                          className="text-error hover:text-error"
                        >
                          <Trash2 size={14} aria-hidden />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-2 text-xs text-text-tertiary">
        Edit a project to set its display order. Move controls swap distinct order values within
        this page.
      </p>

      {/* Pagination */}
      {!isError && data && totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-text-tertiary">
            Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1 || actionsDisabled}
              onClick={() => setPage((p) => p - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft size={14} aria-hidden />
              Prev
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= totalPages || actionsDisabled}
              onClick={() => setPage((p) => p + 1)}
              aria-label="Next page"
            >
              Next
              <ChevronRight size={14} aria-hidden />
            </Button>
          </div>
        </div>
      )}

      {/* Delete confirm dialog */}
      <Dialog
        open={pendingDeleteId !== null}
        onOpenChange={(v) => {
          if (!v && !del.isPending) setPendingDeleteId(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete project permanently?</DialogTitle>
            <DialogDescription>
              <strong className="text-text-primary">{pendingDeleteTitle}</strong> will be
              permanently removed. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="secondary"
              onClick={() => setPendingDeleteId(null)}
              disabled={del.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleDeleteConfirm}
              disabled={del.isPending}
              className="bg-error hover:bg-error/90"
            >
              {del.isPending ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={pendingVisibility !== null}
        onOpenChange={(open) => {
          if (!open && !anyPending) setPendingVisibility(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {pendingVisibility?.action === 'archive' ? 'Archive project?' : 'Unpublish project?'}
            </DialogTitle>
            <DialogDescription>
              {pendingVisibility?.project.title} will be hidden from the public portfolio. You can
              restore it to draft and publish again later.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="secondary"
              disabled={anyPending}
              onClick={() => setPendingVisibility(null)}
            >
              Cancel
            </Button>
            <Button
              disabled={anyPending}
              onClick={() => {
                if (!pendingVisibility) return
                const mutation = pendingVisibility.action === 'archive' ? archive : unpublish
                mutation.mutate(pendingVisibility.project.id, {
                  onSuccess: () => setPendingVisibility(null),
                })
              }}
            >
              {pendingVisibility?.action === 'archive' ? 'Archive' : 'Unpublish'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
