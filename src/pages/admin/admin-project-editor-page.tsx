import { useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { usePageTitle } from '@/hooks/use-page-title'
import { AdminApiError } from '@/lib/admin-api'
import { ProjectForm } from '@/features/admin/projects/project-form'
import { ProjectStatusBadge } from '@/features/admin/projects/project-status-badge'
import { useAdminProject } from '@/features/admin/projects/use-admin-projects'

export function AdminProjectEditorPage() {
  const { projectId } = useParams()
  usePageTitle(projectId ? 'Edit project' : 'New project')
  const { data, isLoading, isFetchedAfterMount, isError, error, refetch } = useAdminProject(
    projectId ?? null,
  )
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold">{projectId ? 'Edit project' : 'New project'}</h1>
      {projectId && (isLoading || (!isFetchedAfterMount && !isError)) && (
        <p role="status">Loading project…</p>
      )}
      {projectId && isError && (
        <div role="alert" className="space-y-3 text-error">
          <p>
            {error instanceof AdminApiError && error.status === 404
              ? 'Project not found.'
              : 'Failed to load project.'}
          </p>
          <Button variant="secondary" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      )}
      {!projectId && <ProjectForm key="new" />}
      {projectId && data && isFetchedAfterMount && !isError && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <ProjectStatusBadge status={data.status} />
            <span className="text-sm text-text-secondary">URL: /work/{data.slug}</span>
          </div>
          <p className="text-sm text-text-secondary">
            The URL stays the same when you rename this project.
            {data.status === 'published'
              ? ' Saved changes appear on the public site immediately.'
              : ' Publish from the project list when ready.'}
          </p>
          <ProjectForm key={data.id} project={data} />
        </>
      )}
    </div>
  )
}
