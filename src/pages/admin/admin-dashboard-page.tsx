import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Mail, FileText, Briefcase, Users, BarChart2, Activity } from 'lucide-react'
import {
  adminGetDashboardSummary,
  adminUpdateAvailability,
  type DashboardSummaryOut,
  type AdminAvailabilityStatus,
} from '@/lib/admin-api'
import { useAdminAuth } from '@/features/admin/auth/admin-auth-context'
import { usePageTitle } from '@/hooks/use-page-title'
import { ADMIN_ROUTES } from '@/constants/routes'
import { toast } from 'sonner'

// ── Data hook ─────────────────────────────────────────────────────────────────

function useDashboard() {
  return useQuery<DashboardSummaryOut>({
    queryKey: ['admin', 'dashboard', 'summary'],
    queryFn: adminGetDashboardSummary,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  })
}

// ── Stat card ─────────────────────────────────────────────────────────────────

interface StatCardProps {
  icon: React.ReactNode
  label: string
  value: number | string
  sub?: string
  href?: string
}

function StatCard({ icon, label, value, sub, href }: StatCardProps) {
  const inner = (
    <div className="hover:bg-muted/30 flex items-start gap-4 rounded-xl border border-border bg-background p-5 transition-colors">
      <div className="bg-muted text-muted-foreground mt-0.5 rounded-lg p-2.5">{icon}</div>
      <div>
        <p className="text-muted-foreground text-xs font-medium">{label}</p>
        <p className="text-foreground mt-1 text-2xl leading-none font-bold">{value}</p>
        {sub && <p className="text-muted-foreground mt-1 text-xs">{sub}</p>}
      </div>
    </div>
  )
  return href ? <Link to={href}>{inner}</Link> : inner
}

// ── Availability badge colours ────────────────────────────────────────────────

const AVAIL_CLASSES: Record<AdminAvailabilityStatus, string> = {
  available: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  limited: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  unavailable: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
}

// ── Quick availability toggle ─────────────────────────────────────────────────

function AvailabilityWidget({
  status,
  message,
}: {
  status: AdminAvailabilityStatus
  message: string | null
}) {
  async function cycle() {
    const next: AdminAvailabilityStatus =
      status === 'available' ? 'limited' : status === 'limited' ? 'unavailable' : 'available'
    try {
      await adminUpdateAvailability({ status: next })
      toast.success(`Status → ${next}`)
    } catch {
      toast.error('Failed to update availability.')
    }
  }

  return (
    <div className="rounded-xl border border-border bg-background p-5">
      <p className="text-muted-foreground mb-3 text-xs font-medium">Availability</p>
      <div className="flex items-center gap-3">
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${AVAIL_CLASSES[status]}`}>
          {status}
        </span>
        <button
          onClick={cycle}
          className="text-muted-foreground hover:text-foreground text-xs underline-offset-2 hover:underline"
        >
          Cycle
        </button>
      </div>
      {message && <p className="text-muted-foreground mt-2 truncate text-xs">{message}</p>}
    </div>
  )
}

// ── Recent activity ───────────────────────────────────────────────────────────

function activityLabel(action: string): string {
  return action.replace(/\./g, ' › ').replace(/_/g, ' ')
}

// ── Page ─────────────────────────────────────────────────────────────────────

export function AdminDashboardPage() {
  usePageTitle('Admin Dashboard')
  const { admin } = useAdminAuth()
  const { data, isLoading } = useDashboard()

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        {admin && (
          <p className="text-muted-foreground mt-1 text-sm">Welcome back, {admin.email}.</p>
        )}
      </div>

      {isLoading || !data ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="bg-muted/30 h-24 animate-pulse rounded-xl border border-border"
            />
          ))}
        </div>
      ) : (
        <>
          {/* Stat grid */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            <StatCard
              icon={<Mail size={18} />}
              label="Unread messages"
              value={data.unread_messages}
              href={ADMIN_ROUTES.CONTACT_MESSAGES}
            />
            <StatCard
              icon={<FileText size={18} />}
              label="Articles"
              value={data.published_articles}
              sub={`${data.total_articles} total`}
              href={ADMIN_ROUTES.ARTICLES}
            />
            <StatCard
              icon={<Briefcase size={18} />}
              label="Projects live"
              value={data.total_projects}
              href={ADMIN_ROUTES.PROJECTS}
            />
            <StatCard
              icon={<Users size={18} />}
              label="Subscribers"
              value={data.active_subscribers}
              sub="active"
              href={ADMIN_ROUTES.NEWSLETTER}
            />
            <StatCard
              icon={<BarChart2 size={18} />}
              label="Views (7d)"
              value={data.views_7d}
              sub={`${data.unique_sessions_7d} unique sessions`}
              href={ADMIN_ROUTES.ANALYTICS}
            />
            {data.availability && (
              <AvailabilityWidget
                status={data.availability.status}
                message={data.availability.message}
              />
            )}
          </div>

          {/* Recent activity */}
          {data.recent_activity.length > 0 && (
            <div>
              <h2 className="text-foreground mb-3 flex items-center gap-2 text-sm font-semibold">
                <Activity size={14} />
                Recent activity
              </h2>
              <div className="divide-y overflow-hidden rounded-xl border border-border">
                {data.recent_activity.map((entry) => (
                  <div
                    key={entry.id}
                    className="hover:bg-muted/30 flex items-center gap-4 bg-background px-4 py-3 text-sm transition-colors"
                  >
                    <span className="text-foreground flex-1 font-medium capitalize">
                      {activityLabel(entry.action)}
                    </span>
                    <span className="text-muted-foreground text-xs">{entry.actor}</span>
                    <span className="text-muted-foreground text-xs whitespace-nowrap tabular-nums">
                      {new Date(entry.created_at).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
