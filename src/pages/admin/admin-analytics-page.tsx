/**
 * AdminAnalyticsPage — privacy-first analytics dashboard at /admin/analytics.
 *
 * Shows: daily views line chart, top pages, top referrers, top countries.
 * Period selector: 7d | 30d | all.
 * No cookies or third-party scripts — all data from our own DB.
 */

import { useState } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { Skeleton } from '@/components/ui/skeleton'
import { usePageTitle } from '@/hooks/use-page-title'
import {
  useAnalyticsSummary,
  useAnalyticsPages,
  useAnalyticsReferrers,
  useAnalyticsCountries,
} from '@/features/admin/analytics/use-admin-analytics'
import type { AnalyticsPeriod } from '@/lib/admin-api'
import { cn } from '@/lib/utils'

// ─── Period picker ────────────────────────────────────────────────────────────

const PERIODS: { label: string; value: AnalyticsPeriod }[] = [
  { label: '7 days',  value: '7d'  },
  { label: '30 days', value: '30d' },
  { label: 'All time', value: 'all' },
]

function PeriodPicker({
  value,
  onChange,
}: {
  value: AnalyticsPeriod
  onChange: (p: AnalyticsPeriod) => void
}) {
  return (
    <div className="flex gap-1 rounded-lg border border-border bg-surface p-1">
      {PERIODS.map((p) => (
        <button
          key={p.value}
          type="button"
          onClick={() => onChange(p.value)}
          className={cn(
            'rounded-md px-3 py-1 text-xs font-medium transition-colors',
            value === p.value
              ? 'bg-accent text-white'
              : 'text-text-secondary hover:text-text-primary',
          )}
        >
          {p.label}
        </button>
      ))}
    </div>
  )
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <p className="text-xs font-semibold uppercase tracking-widest text-text-tertiary">{label}</p>
      <p className="mt-2 text-3xl font-bold text-text-primary">{value}</p>
    </div>
  )
}

// ─── Daily views chart ────────────────────────────────────────────────────────

function DailyChart({ data }: { data: { date: string; views: number }[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-border bg-surface">
        <p className="text-sm text-text-tertiary">No data for this period</p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-text-tertiary">
        Daily Views
      </p>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={data} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 10, fill: 'var(--color-text-tertiary)' }}
            tickFormatter={(v: string) => v.slice(5)} // show MM-DD only
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 10, fill: 'var(--color-text-tertiary)' }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
              fontSize: '12px',
            }}
          />
          <Line
            type="monotone"
            dataKey="views"
            stroke="var(--color-accent)"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

// ─── Breakdown table ──────────────────────────────────────────────────────────

function BreakdownTable({
  title,
  rows,
  labelKey,
  maxViews,
}: {
  title: string
  rows: { label: string; views: number }[]
  labelKey?: string
  maxViews: number
}) {
  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-surface p-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-text-tertiary">
          {title}
        </p>
        <p className="text-sm text-text-tertiary">No data</p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-text-tertiary">
        {title}
      </p>
      <div className="space-y-2">
        {rows.map((row, i) => (
          <div key={i} className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="max-w-[75%] truncate text-xs text-text-primary">
                {row.label}
              </span>
              <span className="text-xs font-medium text-text-secondary">{row.views}</span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-border">
              <div
                className="h-full rounded-full bg-accent"
                style={{ width: `${maxViews > 0 ? (row.views / maxViews) * 100 : 0}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function AdminAnalyticsPage() {
  usePageTitle('Analytics — Admin')
  const [period, setPeriod] = useState<AnalyticsPeriod>('7d')

  const summary   = useAnalyticsSummary(period)
  const pages     = useAnalyticsPages(period, 10)
  const referrers = useAnalyticsReferrers(period, 10)
  const countries = useAnalyticsCountries(period, 10)

  const maxPageViews     = pages.data?.pages[0]?.views ?? 1
  const maxReferrerViews = referrers.data?.referrers[0]?.views ?? 1
  const maxCountryViews  = countries.data?.countries[0]?.views ?? 1

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Analytics</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Privacy-first — no cookies, no third-party scripts, no IP storage.
          </p>
        </div>
        <PeriodPicker value={period} onChange={setPeriod} />
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {summary.isLoading ? (
          <>
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
          </>
        ) : (
          <>
            <StatCard label="Total Views"     value={summary.data?.total_views ?? 0} />
            <StatCard label="Unique Sessions" value={summary.data?.unique_sessions ?? 0} />
            <StatCard
              label="Top Page"
              value={summary.data?.top_page ?? '—'}
            />
          </>
        )}
      </div>

      {/* Daily chart */}
      {summary.isLoading ? (
        <Skeleton className="h-48 rounded-xl" />
      ) : (
        <DailyChart data={summary.data?.daily ?? []} />
      )}

      {/* Breakdown tables */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {pages.isLoading ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : (
          <BreakdownTable
            title="Top Pages"
            rows={(pages.data?.pages ?? []).map((p) => ({ label: p.path, views: p.views }))}
            maxViews={maxPageViews}
          />
        )}

        {referrers.isLoading ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : (
          <BreakdownTable
            title="Top Referrers"
            rows={(referrers.data?.referrers ?? []).map((r) => ({
              label: r.referrer,
              views: r.views,
            }))}
            maxViews={maxReferrerViews}
          />
        )}

        {countries.isLoading ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : (
          <BreakdownTable
            title="Countries"
            rows={(countries.data?.countries ?? []).map((c) => ({
              label: c.country,
              views: c.views,
            }))}
            maxViews={maxCountryViews}
          />
        )}
      </div>
    </div>
  )
}
