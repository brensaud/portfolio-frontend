import { AlertCircle } from 'lucide-react'
import { usePageTitle } from '@/hooks/use-page-title'
import { Skeleton } from '@/components/ui/skeleton'
import { AvailabilityForm } from '@/features/admin/availability/availability-form'
import {
  useAdminAvailability,
  useUpdateAvailability,
} from '@/features/admin/availability/use-admin-availability'
import { type AvailabilityUpdatePayload } from '@/lib/admin-api'

export function AdminAvailabilityPage() {
  usePageTitle('Availability')

  const { data, isLoading, isError } = useAdminAvailability()
  const update = useUpdateAvailability()

  function handleSave(payload: AvailabilityUpdatePayload) {
    update.mutate(payload)
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      {/* Page header */}
      <div className="mb-8">
        <p className="text-xs font-medium uppercase tracking-widest text-text-tertiary">Admin</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-primary">Availability</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Controls the availability badge displayed in the hero and contact sections.
        </p>
      </div>

      {isLoading && (
        <div className="space-y-6">
          <Skeleton variant="rect" className="h-10 w-52" />
          <Skeleton variant="rect" className="h-10 w-52" />
          <Skeleton variant="rect" className="h-24 w-full" />
          <Skeleton variant="rect" className="h-10 w-32" />
        </div>
      )}

      {isError && (
        <div className="flex items-center gap-3 rounded-lg border border-error/30 bg-error/10 px-4 py-3 text-sm text-error">
          <AlertCircle size={16} aria-hidden />
          Failed to load availability settings.
        </div>
      )}

      {data && (
        <AvailabilityForm
          initial={data}
          onSave={handleSave}
          isSaving={update.isPending}
        />
      )}
    </div>
  )
}
