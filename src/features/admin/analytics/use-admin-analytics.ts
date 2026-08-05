import { useQuery } from '@tanstack/react-query'
import {
  adminGetAnalyticsSummary,
  adminGetAnalyticsPages,
  adminGetAnalyticsReferrers,
  adminGetAnalyticsCountries,
  type AnalyticsPeriod,
  type AnalyticsSummaryOut,
  type AnalyticsPagesOut,
  type AnalyticsReferrersOut,
  type AnalyticsCountriesOut,
} from '@/lib/admin-api'

const STALE = 60_000 // 1 minute

export function useAnalyticsSummary(period: AnalyticsPeriod = '7d') {
  return useQuery<AnalyticsSummaryOut>({
    queryKey: ['admin', 'analytics', 'summary', period],
    queryFn: () => adminGetAnalyticsSummary(period),
    staleTime: STALE,
  })
}

export function useAnalyticsPages(period: AnalyticsPeriod = '7d', limit = 10) {
  return useQuery<AnalyticsPagesOut>({
    queryKey: ['admin', 'analytics', 'pages', period, limit],
    queryFn: () => adminGetAnalyticsPages(period, limit),
    staleTime: STALE,
  })
}

export function useAnalyticsReferrers(period: AnalyticsPeriod = '7d', limit = 10) {
  return useQuery<AnalyticsReferrersOut>({
    queryKey: ['admin', 'analytics', 'referrers', period, limit],
    queryFn: () => adminGetAnalyticsReferrers(period, limit),
    staleTime: STALE,
  })
}

export function useAnalyticsCountries(period: AnalyticsPeriod = '7d', limit = 10) {
  return useQuery<AnalyticsCountriesOut>({
    queryKey: ['admin', 'analytics', 'countries', period, limit],
    queryFn: () => adminGetAnalyticsCountries(period, limit),
    staleTime: STALE,
  })
}
