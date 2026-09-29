import { cn } from '@/lib/utils'
import { type AdminProjectStatus } from '@/lib/admin-api'

const VARIANT: Record<AdminProjectStatus, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'bg-surface-raised text-text-tertiary border border-border' },
  published: {
    label: 'Published',
    className: 'bg-success/10 text-success border border-success/20',
  },
  archived: { label: 'Archived', className: 'bg-error/10 text-error border border-error/20' },
}

export function ProjectStatusBadge({ status }: { status: AdminProjectStatus }) {
  const { label, className } = VARIANT[status] ?? VARIANT.draft
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
        className,
      )}
    >
      {label}
    </span>
  )
}
